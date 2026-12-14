import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { PackageClient } from '../package-client/package-client.service.js';
import type { BookingEventsPublisher } from '../events/booking-events.publisher.js';

const TENANT = '11111111-1111-4111-8111-111111111111';
const PKG = '22222222-2222-4222-8222-222222222222';
const BOOKING = '33333333-3333-4333-8333-333333333333';
const KEY = 'key-12345678';
const dto = {
  packageId: PKG,
  customerName: 'Ali',
  customerEmail: 'ali@test.dev',
  seats: 2,
};

function setup() {
  const prisma = {
    booking: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
  };
  const packages = {
    reserve: vi.fn().mockResolvedValue({
      packageId: PKG,
      tenantId: TENANT,
      title: 'Hunza',
      price: '1000.50',
      currency: 'PKR',
    }),
    release: vi.fn().mockResolvedValue(undefined),
  };
  const events = { publish: vi.fn() };
  const service = new BookingsService(
    { db: prisma } as unknown as PrismaService,
    packages as unknown as PackageClient,
    events as unknown as BookingEventsPublisher,
  );
  return { prisma, packages, events, service };
}

describe('BookingsService.create', () => {
  it('reserves seats, snapshots price and tenant, publishes booking.created', async () => {
    const { prisma, packages, events, service } = setup();
    prisma.booking.findUnique.mockResolvedValue(null);
    prisma.booking.create.mockImplementation(({ data }) => ({ id: BOOKING, ...data }));

    const booking = await service.create(KEY, dto);

    expect(packages.reserve).toHaveBeenCalledWith(PKG, 2);
    expect(booking.tenantId).toBe(TENANT);
    expect(booking.totalPrice.toString()).toBe('2001');
    expect(events.publish).toHaveBeenCalledWith('booking.created', booking);
  });

  it('a retry with the same key returns the original booking without reserving again', async () => {
    const { prisma, packages, service } = setup();
    const original = { id: BOOKING, ...dto };
    prisma.booking.findUnique.mockResolvedValue(original);

    await expect(service.create(KEY, dto)).resolves.toBe(original);
    expect(packages.reserve).not.toHaveBeenCalled();
  });

  it('rejects reusing a key for a different request', async () => {
    const { prisma, service } = setup();
    prisma.booking.findUnique.mockResolvedValue({ id: BOOKING, ...dto, seats: 5 });
    await expect(service.create(KEY, dto)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('gives the seats back when the insert fails', async () => {
    const { prisma, packages, service } = setup();
    prisma.booking.findUnique.mockResolvedValue(null);
    prisma.booking.create.mockRejectedValue(new Error('db down'));

    await expect(service.create(KEY, dto)).rejects.toThrow('db down');
    expect(packages.release).toHaveBeenCalledWith(PKG, 2);
  });

  it('a concurrent duplicate releases its seats and returns the winner', async () => {
    const { prisma, packages, service } = setup();
    const winner = { id: BOOKING, ...dto };
    prisma.booking.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(winner);
    prisma.booking.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(service.create(KEY, dto)).resolves.toBe(winner);
    expect(packages.release).toHaveBeenCalledWith(PKG, 2);
  });
});

describe('BookingsService transitions', () => {
  it('only updates bookings of the caller tenant in an allowed status', async () => {
    const { prisma, packages, service } = setup();
    prisma.booking.updateMany.mockResolvedValue({ count: 1 });
    prisma.booking.findUniqueOrThrow.mockResolvedValue({
      id: BOOKING,
      packageId: PKG,
      seats: 2,
    });

    await service.cancel(TENANT, BOOKING);

    expect(prisma.booking.updateMany.mock.calls[0][0].where).toEqual({
      id: BOOKING,
      tenantId: TENANT,
      status: { in: ['PENDING', 'CONFIRMED'] },
    });
    expect(packages.release).toHaveBeenCalledWith(PKG, 2);
  });

  it('409 for a disallowed transition, 404 for another tenant', async () => {
    const { prisma, packages, service } = setup();
    prisma.booking.updateMany.mockResolvedValue({ count: 0 });

    prisma.booking.findFirst.mockResolvedValueOnce({ status: 'CANCELLED' });
    await expect(service.cancel(TENANT, BOOKING)).rejects.toBeInstanceOf(
      ConflictException,
    );

    prisma.booking.findFirst.mockResolvedValueOnce(null);
    await expect(service.confirm(TENANT, BOOKING)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(packages.release).not.toHaveBeenCalled();
  });
});
