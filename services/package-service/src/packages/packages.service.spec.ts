import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  PackagesService,
  normalizeItinerary,
  tripDates,
  todayUtc,
} from './packages.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const TENANT_A = '11111111-1111-4111-8111-111111111111';
const PKG = '22222222-2222-4222-8222-222222222222';

function setup() {
  const prisma = {
    package: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      create: vi.fn(),
    },
  };
  return {
    prisma,
    service: new PackagesService({ db: prisma } as unknown as PrismaService),
  };
}

describe('PackagesService tenant isolation', () => {
  it('anonymous reads only see published packages', async () => {
    const { prisma, service } = setup();
    prisma.package.findFirst.mockResolvedValue({ id: PKG });
    await service.findOne(PKG);
    expect(prisma.package.findFirst).toHaveBeenCalledWith({
      where: { id: PKG, OR: [{ status: 'PUBLISHED' }] },
    });
  });

  it('agency reads also see their own drafts', async () => {
    const { prisma, service } = setup();
    prisma.package.findFirst.mockResolvedValue({ id: PKG });
    await service.findOne(PKG, TENANT_A);
    expect(prisma.package.findFirst).toHaveBeenCalledWith({
      where: { id: PKG, OR: [{ status: 'PUBLISHED' }, { tenantId: TENANT_A }] },
    });
  });

  it('writes are scoped to the caller tenant and 404 for other tenants', async () => {
    const { prisma, service } = setup();
    prisma.package.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.publish(TENANT_A, PKG)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.package.updateMany.mock.calls[0][0].where).toEqual({
      id: PKG,
      tenantId: TENANT_A,
    });

    prisma.package.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.remove(TENANT_A, PKG)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.package.deleteMany).toHaveBeenCalledWith({
      where: { id: PKG, tenantId: TENANT_A },
    });
  });
});

describe('PackagesService travel dates and capacity', () => {
  it('derives endDate from startDate and durationDays', () => {
    const { endDate } = tripDates(new Date('2027-03-10T00:00:00Z'), 5);
    expect(endDate.toISOString()).toBe('2027-03-14T00:00:00.000Z');
    // A one-day trip starts and ends on the same day.
    const oneDay = tripDates(new Date('2027-03-10T00:00:00Z'), 1);
    expect(oneDay.endDate).toEqual(oneDay.startDate);
  });

  it('todayUtc truncates to midnight UTC', () => {
    expect(todayUtc(new Date('2027-03-10T23:59:00Z')).toISOString()).toBe(
      '2027-03-10T00:00:00.000Z',
    );
  });

  it('rejects a start date in the past', async () => {
    const { prisma, service } = setup();
    await expect(
      service.create(TENANT_A, {
        title: 'Trip',
        slug: 'trip',
        description: 'd',
        destination: 'Hunza',
        durationDays: 3,
        price: 100,
        capacity: 10,
        startDate: '2020-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.package.create).not.toHaveBeenCalled();
  });

  it('refuses to shrink capacity below booked seats', async () => {
    const { prisma, service } = setup();
    prisma.package.updateMany.mockResolvedValue({ count: 0 });
    prisma.package.findFirst.mockResolvedValue({ id: PKG, tenantId: TENANT_A });
    await expect(
      service.update(TENANT_A, PKG, { capacity: 2 }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.package.updateMany.mock.calls[0][0].where).toEqual({
      id: PKG,
      tenantId: TENANT_A,
      bookedSeats: { lte: 2 },
    });
  });

  it('recomputes endDate when only durationDays changes', async () => {
    const { prisma, service } = setup();
    prisma.package.findFirst.mockResolvedValue({
      startDate: new Date('2027-03-10T00:00:00Z'),
      durationDays: 5,
      itinerary: [],
    });
    prisma.package.updateMany.mockResolvedValue({ count: 1 });
    await service.update(TENANT_A, PKG, { durationDays: 7 });
    expect(prisma.package.updateMany.mock.calls[0][0].data.endDate).toEqual(
      new Date('2027-03-16T00:00:00Z'),
    );
  });
});

describe('itinerary', () => {
  it('sorts days and drops absent optional fields', () => {
    expect(
      normalizeItinerary(
        [
          { day: 2, title: 'Attabad Lake', location: 'Gojal' },
          { day: 1, title: 'Arrive in Karimabad' },
        ],
        3,
      ),
    ).toEqual([
      { day: 1, title: 'Arrive in Karimabad' },
      { day: 2, title: 'Attabad Lake', location: 'Gojal' },
    ]);
  });

  it('rejects days beyond the trip and duplicate days', () => {
    expect(() => normalizeItinerary([{ day: 4, title: 'x' }], 3)).toThrow(
      BadRequestException,
    );
    expect(() =>
      normalizeItinerary(
        [
          { day: 1, title: 'a' },
          { day: 1, title: 'b' },
        ],
        3,
      ),
    ).toThrow(BadRequestException);
  });

  it('blocks shortening a trip below its stored itinerary', async () => {
    const { prisma, service } = setup();
    prisma.package.findFirst.mockResolvedValue({
      startDate: new Date('2027-03-10T00:00:00Z'),
      durationDays: 5,
      itinerary: [{ day: 5, title: 'Return' }],
    });
    await expect(
      service.update(TENANT_A, PKG, { durationDays: 3 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.package.updateMany).not.toHaveBeenCalled();
  });
});
