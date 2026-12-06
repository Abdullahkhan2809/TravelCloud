import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { PackageClient } from '../package-client/package-client.service.js';
import { BookingEventsPublisher } from '../events/booking-events.publisher.js';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, PackageClient, BookingEventsPublisher],
})
export class BookingsModule {}
