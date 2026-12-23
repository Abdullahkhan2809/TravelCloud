"""Redis Streams consumer for booking events.

At-least-once delivery: a message is acked only after it is handled. Failures
stay pending and are reclaimed after RETRY_DELAY_MS; after MAX_ATTEMPTS the
event goes to the dead-letter stream.
"""

import json
import logging

from redis.asyncio import Redis
from redis.exceptions import ResponseError

from app import config
from app.services.notifier import render
from app.tracing import consume_span

logger = logging.getLogger("notification-service.consumer")

CHANNEL = "email"


class BookingEventsConsumer:
    def __init__(self, redis: Redis, repo, provider, max_attempts: int = config.MAX_ATTEMPTS):
        self.redis = redis
        self.repo = repo
        self.provider = provider
        self.max_attempts = max_attempts

    async def ensure_group(self) -> None:
        try:
            await self.redis.xgroup_create(
                config.STREAM, config.CONSUMER_GROUP, id="0", mkstream=True
            )
        except ResponseError as error:
            if "BUSYGROUP" not in str(error):
                raise

    async def handle(self, fields: dict) -> str:
        """Returns 'sent', 'duplicate', 'ignored', 'retry' or 'dead'. All but 'retry' are acked."""
        try:
            event = json.loads(fields["event"])
            email = render(event)
        except (KeyError, TypeError, ValueError) as error:
            await self.dead_letter(fields, f"malformed event: {error!r}")
            return "dead"
        if email is None:
            return "ignored"

        attempt = await self.repo.begin_attempt(event, CHANNEL, email.to)
        if attempt is None:
            return "duplicate"

        try:
            await self.provider.send(email)
        except Exception as error:  # any provider failure is retryable
            dead = attempt >= self.max_attempts
            await self.repo.mark_failed(event["eventId"], CHANNEL, str(error), dead)
            if dead:
                await self.dead_letter(fields, str(error))
                return "dead"
            logger.warning("attempt %s for %s failed: %s", attempt, event["eventId"], error)
            return "retry"

        await self.repo.mark_sent(event["eventId"], CHANNEL)
        return "sent"

    async def process(self, message_id: str, fields: dict | None) -> None:
        if fields is None:  # trimmed from the stream while pending
            await self.redis.xack(config.STREAM, config.CONSUMER_GROUP, message_id)
            return
        with consume_span(config.STREAM, fields):
            try:
                outcome = await self.handle(fields)
            except Exception:
                # e.g. database down: leave pending so it is reclaimed later.
                logger.exception("error handling %s; will retry", message_id)
                return
            if outcome != "retry":
                await self.redis.xack(config.STREAM, config.CONSUMER_GROUP, message_id)
            logger.info("%s -> %s", message_id, outcome)

    async def dead_letter(self, fields: dict, reason: str) -> None:
        await self.redis.xadd(config.DEAD_LETTER_STREAM, {**fields, "error": reason})
        logger.error("dead-lettered event: %s", reason)

    async def run_once(self) -> None:
        # Retries first: reclaim messages that failed or whose worker died.
        _, claimed, _ = await self.redis.xautoclaim(
            config.STREAM, config.CONSUMER_GROUP, config.CONSUMER_NAME,
            min_idle_time=config.RETRY_DELAY_MS, start_id="0-0", count=10,
        )
        for message_id, fields in claimed:
            await self.process(message_id, fields)

        response = await self.redis.xreadgroup(
            config.CONSUMER_GROUP, config.CONSUMER_NAME,
            {config.STREAM: ">"}, count=10, block=2000,
        )
        for _, messages in response or []:
            for message_id, fields in messages:
                await self.process(message_id, fields)
