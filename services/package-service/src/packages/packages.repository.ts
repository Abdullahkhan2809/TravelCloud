import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma, TravelPackage } from '../generated/prisma/client.js';
import { PackageStatus } from '../generated/prisma/enums.js';

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Every tenant-scoped method takes tenantId and puts it in the WHERE clause.
 * Updates use updateMany({ id, tenantId }) so a row from another tenant is
 * never touched, even if the caller guesses its id.
 */
@Injectable()
export class PackagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.TravelPackageCreateInput): Promise<TravelPackage> {
    return this.prisma.travelPackage.create({ data });
  }

  findForTenant(tenantId: string, id: string): Promise<TravelPackage | null> {
    return this.prisma.travelPackage.findFirst({
      where: { id, tenantId, status: { not: PackageStatus.ARCHIVED } },
    });
  }

  async listForTenant(
    tenantId: string,
    page: number,
    limit: number,
    status?: PackageStatus,
  ): Promise<Page<TravelPackage>> {
    const where: Prisma.TravelPackageWhereInput = {
      tenantId,
      status: status ?? { not: PackageStatus.ARCHIVED },
    };
    return this.paginate(where, page, limit);
  }

  /** Returns the number of rows changed: 0 means not found for this tenant. */
  async updateForTenant(
    tenantId: string,
    id: string,
    data: Prisma.TravelPackageUpdateManyMutationInput,
  ): Promise<number> {
    const { count } = await this.prisma.travelPackage.updateMany({
      where: { id, tenantId, status: { not: PackageStatus.ARCHIVED } },
      data,
    });
    return count;
  }

  findPublished(id: string): Promise<TravelPackage | null> {
    return this.prisma.travelPackage.findFirst({
      where: { id, status: PackageStatus.PUBLISHED },
    });
  }

  listPublished(
    page: number,
    limit: number,
    filters: { agencyId?: string; destination?: string },
  ): Promise<Page<TravelPackage>> {
    const where: Prisma.TravelPackageWhereInput = {
      status: PackageStatus.PUBLISHED,
      ...(filters.agencyId && { tenantId: filters.agencyId }),
      ...(filters.destination && {
        destination: { contains: filters.destination, mode: 'insensitive' },
      }),
    };
    return this.paginate(where, page, limit);
  }

  private async paginate(
    where: Prisma.TravelPackageWhereInput,
    page: number,
    limit: number,
  ): Promise<Page<TravelPackage>> {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.travelPackage.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.travelPackage.count({ where }),
    ]);
    return { items, total, page, limit };
  }
}
