import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RlsInternal } from '../prisma/rls.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { ListBookingsDto } from './dto/list-bookings.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,100}$/;
const BookingId = () => Param('bookingId', new ParseUUIDPipe());

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  /**
   * Public: customers book without an account. Runs as internal for RLS: the
   * idempotency lookup spans tenants, and tenantId comes from package-service.
   */
  @Post()
  @RlsInternal()
  create(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateBookingDto,
  ) {
    if (!idempotencyKey || !IDEMPOTENCY_KEY.test(idempotencyKey)) {
      throw new BadRequestException(
        'Idempotency-Key header is required (8-100 letters, digits, - or _)',
      );
    }
    return this.bookings.create(idempotencyKey, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListBookingsDto) {
    return this.bookings.list(user.tenantId, query);
  }

  @Get(':bookingId')
  @UseGuards(JwtAuthGuard)
  findOne(@CurrentUser() user: AuthenticatedUser, @BookingId() bookingId: string) {
    return this.bookings.findOne(user.tenantId, bookingId);
  }

  @Patch(':bookingId/confirm')
  @UseGuards(JwtAuthGuard)
  confirm(@CurrentUser() user: AuthenticatedUser, @BookingId() bookingId: string) {
    return this.bookings.confirm(user.tenantId, bookingId);
  }

  @Patch(':bookingId/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(@CurrentUser() user: AuthenticatedUser, @BookingId() bookingId: string) {
    return this.bookings.cancel(user.tenantId, bookingId);
  }
}
