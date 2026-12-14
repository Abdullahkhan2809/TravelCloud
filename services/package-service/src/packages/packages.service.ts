import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PackageStatus, Prisma } from '../generated/prisma/client.js';
import { CreatePackageDto } from './dto/create-package.dto.js';
import { UpdatePackageDto } from './dto/update-package.dto.js';
import { ListPackagesDto } from './dto/list-packages.dto.js';
import { ItineraryDayDto } from './dto/itinerary-day.dto.js';

const DAY_MS = 86_400_000;

/** Midnight UTC today; travel dates are stored as UTC calendar dates. */
export function todayUtc(now = new Date()) {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/** The trip ends on day N, so endDate = startDate + (durationDays - 1). */
export function tripDates(startDate: Date, durationDays: number) {
  return {
    startDate,
    endDate: new Date(startDate.getTime() + (durationDays - 1) * DAY_MS),
  };
}

/** Each day must fall inside the trip and appear once; returned sorted by day. */
export function normalizeItinerary(
  days: ItineraryDayDto[],
  durationDays: number,
): Prisma.InputJsonArray {
  const seen = new Set<number>();
  for (const { day } of days) {
    if (day > durationDays) {
      throw new BadRequestException(
        `Itinerary day ${day} is beyond durationDays (${durationDays})`,
      );
    }
    if (seen.has(day)) {
      throw new BadRequestException(`Itinerary day ${day} is listed twice`);
    }
    seen.add(day);
  }
  return [...days]
    .sort((a, b) => a.day - b.day)
    .map(({ day, title, description, location }) => ({
      day,
      title,
      ...(description !== undefined && { description }),
      ...(location !== undefined && { location }),
    }));
}

@Injectable()
export class PackagesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    tenantId: string,
    { startDate, itinerary = [], ...fields }: CreatePackageDto,
  ) {
    const dates = tripDates(this.parseStartDate(startDate), fields.durationDays);
    try {
      return await this.prisma.db.package.create({
        data: {
          ...fields,
          ...dates,
          itinerary: normalizeItinerary(itinerary, fields.durationDays),
          tenantId,
        },
      });
    } catch (error) {
      throw this.mapConflict(error);
    }
  }

  /** Public catalogue: published, not-yet-departed packages of every agency. */
  listPublished(query: ListPackagesDto) {
    return this.paginate(
      {
        status: PackageStatus.PUBLISHED,
        startDate: { gte: todayUtc() },
        ...(query.destination && {
          destination: { contains: query.destination, mode: 'insensitive' },
        }),
      },
      query,
    );
  }

  /** Agency dashboard: every package of the caller's tenant, any status. */
  listForTenant(tenantId: string, query: ListPackagesDto) {
    return this.paginate({ tenantId }, query);
  }

  /** Published packages are public; drafts are visible only to their tenant. */
  async findOne(packageId: string, tenantId?: string) {
    const visibility: Prisma.PackageWhereInput[] = [
      { status: PackageStatus.PUBLISHED },
    ];
    if (tenantId) visibility.push({ tenantId });

    const pkg = await this.prisma.db.package.findFirst({
      where: { id: packageId, OR: visibility },
    });
    if (!pkg) throw new NotFoundException('Package not found');
    return pkg;
  }

  /** What the booking service checks before accepting a booking. */
  async availability(packageId: string, tenantId?: string) {
    const pkg = await this.findOne(packageId, tenantId);
    const availableSeats = pkg.capacity - pkg.bookedSeats;
    return {
      packageId: pkg.id,
      status: pkg.status,
      startDate: pkg.startDate,
      endDate: pkg.endDate,
      capacity: pkg.capacity,
      bookedSeats: pkg.bookedSeats,
      availableSeats,
      bookable:
        pkg.status === PackageStatus.PUBLISHED &&
        pkg.startDate >= todayUtc() &&
        availableSeats > 0,
    };
  }

  /**
   * Atomically takes seats on a bookable package. The increment runs as one
   * UPDATE, and the packages_booked_seats_check constraint rejects it if it
   * would exceed capacity, so concurrent bookings cannot oversell.
   */
  async reserveSeats(packageId: string, seats: number) {
    let count: number;
    try {
      ({ count } = await this.prisma.db.package.updateMany({
        where: {
          id: packageId,
          status: PackageStatus.PUBLISHED,
          startDate: { gte: todayUtc() },
        },
        data: { bookedSeats: { increment: seats } },
      }));
    } catch (error) {
      if (String(error).includes('packages_booked_seats_check')) {
        throw new ConflictException('Not enough seats available');
      }
      throw error;
    }
    if (count === 0) {
      throw new NotFoundException('Package not found or not open for booking');
    }
    const pkg = await this.prisma.db.package.findUniqueOrThrow({
      where: { id: packageId },
    });
    return {
      packageId: pkg.id,
      tenantId: pkg.tenantId,
      title: pkg.title,
      price: pkg.price,
      currency: pkg.currency,
      startDate: pkg.startDate,
      seatsRemaining: pkg.capacity - pkg.bookedSeats,
    };
  }

  /** Gives seats back after a cancellation or a failed booking insert. */
  async releaseSeats(packageId: string, seats: number) {
    const { count } = await this.prisma.db.package.updateMany({
      where: { id: packageId, bookedSeats: { gte: seats } },
      data: { bookedSeats: { decrement: seats } },
    });
    if (count === 0) throw new NotFoundException('Package not found');
  }

  async update(tenantId: string, packageId: string, dto: UpdatePackageDto) {
    const { startDate, itinerary, ...fields } = dto;
    const data: Prisma.PackageUpdateManyMutationInput = { ...fields };

    // These inputs depend on stored values (end date, itinerary range), so load them.
    if (
      startDate !== undefined ||
      dto.durationDays !== undefined ||
      itinerary !== undefined
    ) {
      const current = await this.findOwned(tenantId, packageId);
      const durationDays = dto.durationDays ?? current.durationDays;
      Object.assign(
        data,
        tripDates(
          startDate ? this.parseStartDate(startDate) : current.startDate,
          durationDays,
        ),
      );
      // A shorter trip must not leave days past its end in the stored itinerary.
      data.itinerary = normalizeItinerary(
        itinerary ??
          (current.itinerary as unknown as ItineraryDayDto[]),
        durationDays,
      );
    }

    // Capacity may only shrink down to the seats already booked.
    const guard: Prisma.PackageWhereInput =
      dto.capacity === undefined ? {} : { bookedSeats: { lte: dto.capacity } };

    try {
      return await this.updateOwned(tenantId, packageId, data, guard);
    } catch (error) {
      throw this.mapConflict(error);
    }
  }

  publish(tenantId: string, packageId: string) {
    return this.updateOwned(tenantId, packageId, {
      status: PackageStatus.PUBLISHED,
      publishedAt: new Date(),
    });
  }

  unpublish(tenantId: string, packageId: string) {
    return this.updateOwned(tenantId, packageId, {
      status: PackageStatus.DRAFT,
      publishedAt: null,
    });
  }

  async remove(tenantId: string, packageId: string) {
    const { count } = await this.prisma.db.package.deleteMany({
      where: { id: packageId, tenantId },
    });
    if (count === 0) throw new NotFoundException('Package not found');
  }

  // Filtering on tenantId as well as id keeps one agency from touching another's rows.
  private async updateOwned(
    tenantId: string,
    packageId: string,
    data: Prisma.PackageUpdateManyMutationInput,
    guard: Prisma.PackageWhereInput = {},
  ) {
    const { count } = await this.prisma.db.package.updateMany({
      where: { id: packageId, tenantId, ...guard },
      data,
    });
    if (count === 0) {
      // findOwned throws 404 if the package isn't ours; if it is, the guard failed.
      await this.findOwned(tenantId, packageId);
      throw new ConflictException(
        'Capacity cannot be lower than the seats already booked',
      );
    }
    return this.prisma.db.package.findUniqueOrThrow({ where: { id: packageId } });
  }

  private async findOwned(tenantId: string, packageId: string) {
    const pkg = await this.prisma.db.package.findFirst({
      where: { id: packageId, tenantId },
    });
    if (!pkg) throw new NotFoundException('Package not found');
    return pkg;
  }

  private parseStartDate(value: string) {
    const date = new Date(`${value}T00:00:00.000Z`);
    if (date < todayUtc()) {
      throw new BadRequestException('startDate cannot be in the past');
    }
    return date;
  }

  private async paginate(
    where: Prisma.PackageWhereInput,
    { page, limit }: ListPackagesDto,
  ) {
    // Two reads, not $transaction([...]): every db query already runs in its own RLS transaction.
    const [items, total] = await Promise.all([
      this.prisma.db.package.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.db.package.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  private mapConflict(error: unknown) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return new ConflictException('A package with this slug already exists');
    }
    return error;
  }
}
