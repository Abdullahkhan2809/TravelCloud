import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { randomUUID } from 'node:crypto';
import type { Booking } from '../generated/prisma/client.js';
import { traced } from '../tracing.js';

export type BookingEventType =
  | 'booking.created'
  | 'booking.confirmed'
  | 'booking.cancelled';

/** Publishes versioned booking events to a Redis Stream for notification-service. */
@Injectable()
export class BookingEventsPublisher implements OnModuleDestroy {
  private readonly logger = new Logger(BookingEventsPublisher.name);
  private readonly redis: Redis;
  private readonly stream: string;

  constructor(config: ConfigService) {
    // Fail fast instead of queueing commands forever while Redis is down.
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'), {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    });
    this.redis.on('error', (e) => this.logger.warn(`Redis: ${e.message}`));
    this.stream = config.get<string>('BOOKING_EVENTS_STREAM') ?? 'booking-events';
  }

  async publish(type: BookingEventType, booking: Booking) {
    const event = {
      eventId: randomUUID(),
      type,
      version: 1,
      occurredAt: new Date().toISOString(),
      booking: {
        id: booking.id,
        tenantId: booking.tenantId,
        packageId: booking.packageId,
        packageTitle: booking.packageTitle,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        seats: booking.seats,
        totalPrice: booking.totalPrice.toString(),
        currency: booking.currency,
        status: booking.status,
      },
    };
    try {
      const { host, port } = this.redis.options;
      // Trace headers ride along as extra stream fields, so the worker continues this trace.
      await traced(`redis/${this.stream}`, `${host}:${port}`, 'redis', (trace) =>
        this.redis.xadd(
          this.stream, 'MAXLEN', '~', '100000', '*', 'event', JSON.stringify(event),
          ...Object.entries(trace).flat(),
        ),
      );
    } catch (error) {
      // shortcut: the booking is already committed, so a Redis outage drops the
      // event; move to a transactional outbox before production.
      this.logger.error(`Failed to publish ${type} for ${booking.id}: ${error}`);
    }
  }

  async onModuleDestroy() {
    this.redis.disconnect();
  }
}
