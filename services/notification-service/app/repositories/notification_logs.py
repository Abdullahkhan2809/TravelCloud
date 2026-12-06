"""Delivery log; one row per (event, channel) makes processing idempotent."""

import asyncpg

SCHEMA_SQL = """
CREATE SCHEMA IF NOT EXISTS notifications;
CREATE TABLE IF NOT EXISTS notifications.notification_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id    uuid NOT NULL,
  event_type  text NOT NULL,
  tenant_id   uuid NOT NULL,
  booking_id  uuid NOT NULL,
  channel     text NOT NULL,
  recipient   text NOT NULL,
  status      text NOT NULL CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'DEAD')),
  attempts    int  NOT NULL DEFAULT 0,
  last_error  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, channel)
);
CREATE INDEX IF NOT EXISTS notification_logs_tenant_booking_idx
  ON notifications.notification_logs (tenant_id, booking_id);
"""


async def apply_schema(pool: asyncpg.Pool) -> None:
    # shortcut: idempotent DDL at startup instead of a migration tool; adopt
    # Alembic once this table needs its first change.
    async with pool.acquire() as conn:
        await conn.execute(SCHEMA_SQL)


class NotificationLogRepository:
    def __init__(self, pool: asyncpg.Pool):
        self.pool = pool

    async def begin_attempt(self, event: dict, channel: str, recipient: str) -> int | None:
        """Counts an attempt and returns its number, or None if already finished.

        One atomic statement, so two workers handling a redelivered event
        cannot both treat it as new.
        """
        booking = event["booking"]
        return await self.pool.fetchval(
            """
            INSERT INTO notifications.notification_logs
              (event_id, event_type, tenant_id, booking_id, channel, recipient, status, attempts)
            VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', 1)
            ON CONFLICT (event_id, channel) DO UPDATE
              SET attempts = notification_logs.attempts + 1, updated_at = now()
              WHERE notification_logs.status NOT IN ('SENT', 'DEAD')
            RETURNING attempts
            """,
            event["eventId"], event["type"], booking["tenantId"], booking["id"],
            channel, recipient,
        )

    async def mark_sent(self, event_id: str, channel: str) -> None:
        await self.pool.execute(
            """UPDATE notifications.notification_logs
               SET status = 'SENT', last_error = NULL, updated_at = now()
               WHERE event_id = $1 AND channel = $2""",
            event_id, channel,
        )

    async def mark_failed(self, event_id: str, channel: str, error: str, dead: bool) -> None:
        await self.pool.execute(
            """UPDATE notifications.notification_logs
               SET status = $3, last_error = $4, updated_at = now()
               WHERE event_id = $1 AND channel = $2""",
            event_id, channel, "DEAD" if dead else "FAILED", error[:1000],
        )
