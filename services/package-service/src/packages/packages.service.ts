import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { AuthUser } from '../auth/auth-user.js';
import { TravelPackage } from '../generated/prisma/client.js';
import { PackageStatus } from '../generated/prisma/enums.js';
import { CreatePackageDto } from './dto/create-package.dto.js';
import { UpdatePackageDto } from './dto/update-package.dto.js';
import {
  ListPackagesQueryDto,
  PublicListPackagesQueryDto,
} from './dto/list-packages-query.dto.js';
import { Page, PackagesRepository } from './packages.repository.js';

export type PublicPackage = Omit<TravelPackage, 'createdBy'>;

@Injectable()
export class PackagesService {
  constructor(private readonly repo: PackagesRepository) {}

  // ---------- agency (tenant-scoped) ----------

  create(user: AuthUser, dto: CreatePackageDto): Promise<TravelPackage> {
    const startDate = toDate(dto.startDate);
    const endDate = toDate(dto.endDate);
    assertDateRange(startDate, endDate);

    return this.repo.create({
      tenantId: user.tenantId,
      createdBy: user.userId,
      title: dto.title,
      description: dto.description,
      destination: dto.destination,
      durationDays: dto.durationDays,
      price: dto.price,
      currency: dto.currency,
      capacity: dto.capacity,
      startDate,
      endDate,
    });
  }

  list(
    user: AuthUser,
    query: ListPackagesQueryDto,
  ): Promise<Page<TravelPackage>> {
    return this.repo.listForTenant(
      user.tenantId,
      query.page,
      query.limit,
      query.status,
    );
  }

  async findOne(user: AuthUser, id: string): Promise<TravelPackage> {
    const pkg = await this.repo.findForTenant(user.tenantId, id);
    // 404 (not 403) for other tenants' ids so ids can't be probed.
    if (!pkg) throw new NotFoundException('Package not found');
    return pkg;
  }

  async update(
    user: AuthUser,
    id: string,
    dto: UpdatePackageDto,
  ): Promise<TravelPackage> {
    const current = await this.findOne(user, id);

    const startDate =
      dto.startDate !== undefined ? toDate(dto.startDate) : current.startDate;
    const endDate =
      dto.endDate !== undefined ? toDate(dto.endDate) : current.endDate;
    assertDateRange(startDate, endDate);

    await this.mutate(user, id, {
      ...dto,
      startDate,
      endDate,
    });
    return this.findOne(user, id);
  }

  /** Soft delete: archived packages disappear from every listing but stay
   *  in the table so existing bookings that reference them stay valid. */
  async remove(user: AuthUser, id: string): Promise<void> {
    await this.findOne(user, id);
    await this.mutate(user, id, {
      status: PackageStatus.ARCHIVED,
      publishedAt: null,
    });
  }

  async publish(user: AuthUser, id: string): Promise<TravelPackage> {
    const pkg = await this.findOne(user, id);
    if (pkg.status === PackageStatus.PUBLISHED) {
      throw new ConflictException('Package is already published');
    }
    if (pkg.endDate && pkg.endDate < startOfToday()) {
      throw new BadRequestException(
        'Cannot publish a package whose end date has passed',
      );
    }
    await this.mutate(user, id, {
      status: PackageStatus.PUBLISHED,
      publishedAt: new Date(),
    });
    return this.findOne(user, id);
  }

  async unpublish(user: AuthUser, id: string): Promise<TravelPackage> {
    const pkg = await this.findOne(user, id);
    if (pkg.status !== PackageStatus.PUBLISHED) {
      throw new ConflictException('Package is not published');
    }
    await this.mutate(user, id, {
      status: PackageStatus.DRAFT,
      publishedAt: null,
    });
    return this.findOne(user, id);
  }

  // ---------- public catalogue ----------

  async listPublic(
    query: PublicListPackagesQueryDto,
  ): Promise<Page<PublicPackage>> {
    const page = await this.repo.listPublished(query.page, query.limit, {
      agencyId: query.agencyId,
      destination: query.destination,
    });
    return { ...page, items: page.items.map(toPublic) };
  }

  async findPublic(id: string): Promise<PublicPackage> {
    const pkg = await this.repo.findPublished(id);
    if (!pkg) throw new NotFoundException('Package not found');
    return toPublic(pkg);
  }

  // ---------- helpers ----------

  private async mutate(
    user: AuthUser,
    id: string,
    data: Parameters<PackagesRepository['updateForTenant']>[2],
  ): Promise<void> {
    const count = await this.repo.updateForTenant(user.tenantId, id, data);
    if (count === 0) throw new NotFoundException('Package not found');
  }
}

function toPublic({
  createdBy: _createdBy,
  ...rest
}: TravelPackage): PublicPackage {
  return rest;
}

function toDate(value?: string | null): Date | null {
  return value ? new Date(`${value.slice(0, 10)}T00:00:00.000Z`) : null;
}

function assertDateRange(start: Date | null, end: Date | null) {
  if (start && end && end < start) {
    throw new BadRequestException('endDate must be on or after startDate');
  }
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}
