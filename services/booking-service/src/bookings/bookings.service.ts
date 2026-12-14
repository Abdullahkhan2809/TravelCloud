import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Booking, BookingStatus, Prisma } from '../generated/prisma/client.js';
import { PackageClient } from '../package-client/package-client.service.js';
import { BookingEventsPublisher } from '../events/booking-events.publisher.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsDto } from './dto/list-bookings.dto.js';

/** Which statuses each transition may start from. */
export const ALLOWED_FROM: Record<'confirm' | 'cancel', BookingStatus[]> = {
  confirm: [BookingStatus.PENDING],
  cancel: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
};

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly packages: PackageClient,
    private readonly events: BookingEventsPublisher,
  ) {}

  async create(idempotencyKey: string, dto: CreateBookingDto) {
    const existing = await this.prisma.db.booking.findUnique({
      where: { idempotencyKey },
    });
    if (existing) return this.replay(existing, dto);

    // Seats are taken first; if the insert then fails they are given back.
    const pkg = await this.packages.reserve(dto.packageId, dto.seats);
    const unitPrice = new Prisma.Decimal(pkg.price);

    let booking: Booking;
    try {
      booking = await this.prisma.db.booking.create({
        data: {
          tenantId: pkg.tenantId,
          packageId: pkg.packageId,
          packageTitle: pkg.title,
          unitPrice,
          totalPrice: unitPrice.mul(dto.seats),
          currency: pkg.currency,
          customerName: dto.customerName,
          customerEmail: dto.customerEmail,
          seats: dto.seats,
          idempotencyKey,
        },
      });
    } catch (error) {
      await this.releaseQuietly(dto.packageId, dto.seats);
      // A concurrent retry with the same key won the race: return its booking.
      if (isUniqueViolation(error)) {
        const winner = await this.prisma.db.booking.findUnique({
          where: { idempotencyKey },
        });
        if (winner) return this.replay(winner, dto);
      }
      throw error;
    }

    await this.events.publish('booking.created', booking);
    return booking;
  }

  list(tenantId: string, { page, limit, status }: ListBookingsDto) {
    const where: Prisma.BookingWhereInput = { tenantId, ...(status && { status }) };
    // Two reads, not $transaction([...]): every db query already runs in its own RLS transaction.
    return Promise.all([
      this.prisma.db.booking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.db.booking.count({ where }),
    ]).then(([items, total]) => ({ items, total, page, limit }));
  }

  async findOne(tenantId: string, bookingId: string) {
    const booking = await this.prisma.db.booking.findFirst({
      where: { id: bookingId, tenantId },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    return booking;
  }

  async confirm(tenantId: string, bookingId: string) {
    const booking = await this.transition(tenantId, bookingId, 'confirm', {
      status: BookingStatus.CONFIRMED,
      confirmedAt: new Date(),
    });
    await this.events.publish('booking.confirmed', booking);
    return booking;
  }

  async cancel(tenantId: string, bookingId: string) {
    const booking = await this.transition(tenantId, bookingId, 'cancel', {
      status: BookingStatus.CANCELLED,
      cancelledAt: new Date(),
    });
    await this.releaseQuietly(booking.packageId, booking.seats);
    await this.events.publish('booking.cancelled', booking);
    return booking;
  }

  /**
   * The status check is in the UPDATE's WHERE clause, so two concurrent
   * cancels cannot both succeed (and release the seats twice).
   */
  private async transition(
    tenantId: string,
    bookingId: string,
    action: keyof typeof ALLOWED_FROM,
    data: Prisma.BookingUpdateManyMutationInput,
  ) {
    const { count } = await this.prisma.db.booking.updateMany({
      where: { id: bookingId, tenantId, status: { in: ALLOWED_FROM[action] } },
      data,
    });
    if (count === 0) {
      const current = await this.findOne(tenantId, bookingId); // 404 if not ours
      throw new ConflictException(
        `Cannot ${action} a booking that is ${current.status}`,
      );
    }
    return this.prisma.db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  }

  private replay(existing: Booking, dto: CreateBookingDto) {
    if (
      existing.packageId !== dto.packageId ||
      existing.seats !== dto.seats ||
      existing.customerEmail !== dto.customerEmail
    ) {
      throw new UnprocessableEntityException(
        'Idempotency-Key was already used for a different booking request',
      );
    }
    return existing;
  }

  private async releaseQuietly(packageId: string, seats: number) {
    try {
      await this.packages.release(packageId, seats);
    } catch (error) {
      // shortcut: a failed release leaks seats until fixed by hand; add a retry
      // job (or reservation holds with expiry) before production.
      this.logger.error(`Could not release ${seats} seats on ${packageId}: ${error}`);
    }
  }
}

function isUniqueViolation(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
  );
}
