import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PackagesService } from '../packages.service.js';
import { PackagesRepository } from '../packages.repository.js';
import { AuthUser } from '../../auth/auth-user.js';

const tenantA: AuthUser = {
  userId: '11111111-1111-4111-8111-111111111111',
  tenantId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  role: 'OWNER',
};
const pkgId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

function basePackage(overrides: Record<string, unknown> = {}) {
  return {
    id: pkgId,
    tenantId: tenantA.tenantId,
    title: 'Hunza Valley Tour',
    description: null,
    destination: 'Hunza',
    durationDays: 5,
    price: '45000.00',
    currency: 'PKR',
    capacity: 20,
    startDate: null,
    endDate: null,
    status: 'DRAFT',
    publishedAt: null,
    createdBy: tenantA.userId,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeRepo() {
  return {
    create: vi.fn(),
    findForTenant: vi.fn(),
    listForTenant: vi.fn(),
    updateForTenant: vi.fn().mockResolvedValue(1),
    findPublished: vi.fn(),
    listPublished: vi.fn(),
  };
}

describe('PackagesService', () => {
  let repo: ReturnType<typeof makeRepo>;
  let service: PackagesService;

  beforeEach(() => {
    repo = makeRepo();
    service = new PackagesService(repo as unknown as PackagesRepository);
  });

  it('create takes tenantId and createdBy from the token, not the body', async () => {
    repo.create.mockResolvedValue(basePackage());
    await service.create(tenantA, {
      title: 'Hunza Valley Tour',
      destination: 'Hunza',
      durationDays: 5,
      price: '45000.00',
      currency: 'PKR',
      capacity: 20,
    });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: tenantA.tenantId,
        createdBy: tenantA.userId,
      }),
    );
  });

  it('rejects an end date before the start date', () => {
    expect(() =>
      service.create(tenantA, {
        title: 'x tour',
        destination: 'Swat',
        durationDays: 2,
        price: '10',
        currency: 'PKR',
        capacity: 1,
        startDate: '2027-05-05',
        endDate: '2027-05-01',
      }),
    ).toThrow(BadRequestException);
  });

  it('returns 404 when the package belongs to another tenant', async () => {
    repo.findForTenant.mockResolvedValue(null);
    await expect(service.findOne(tenantA, pkgId)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repo.findForTenant).toHaveBeenCalledWith(tenantA.tenantId, pkgId);
  });

  it('update scopes the write by tenant', async () => {
    repo.findForTenant.mockResolvedValue(basePackage());
    await service.update(tenantA, pkgId, { title: 'New title' });
    expect(repo.updateForTenant).toHaveBeenCalledWith(
      tenantA.tenantId,
      pkgId,
      expect.objectContaining({ title: 'New title' }),
    );
  });

  it('update validates dates against the stored values', async () => {
    repo.findForTenant.mockResolvedValue(
      basePackage({ startDate: new Date('2027-05-10T00:00:00Z') }),
    );
    await expect(
      service.update(tenantA, pkgId, { endDate: '2027-05-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('publish refuses an already published package', async () => {
    repo.findForTenant.mockResolvedValue(basePackage({ status: 'PUBLISHED' }));
    await expect(service.publish(tenantA, pkgId)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('publish refuses a package whose end date has passed', async () => {
    repo.findForTenant.mockResolvedValue(
      basePackage({ endDate: new Date('2020-01-01T00:00:00Z') }),
    );
    await expect(service.publish(tenantA, pkgId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('remove archives instead of deleting', async () => {
    repo.findForTenant.mockResolvedValue(basePackage());
    await service.remove(tenantA, pkgId);
    expect(repo.updateForTenant).toHaveBeenCalledWith(tenantA.tenantId, pkgId, {
      status: 'ARCHIVED',
      publishedAt: null,
    });
  });

  it('public reads hide createdBy', async () => {
    repo.findPublished.mockResolvedValue(basePackage({ status: 'PUBLISHED' }));
    const pkg = await service.findPublic(pkgId);
    expect(pkg).not.toHaveProperty('createdBy');
  });
});
