"""Queue worker entrypoint: python -m app.worker"""

import asyncio
import logging

import asyncpg
from redis.asyncio import Redis

from app import config
from app.consumers.booking_events import BookingEventsConsumer
from app.repositories.notification_logs import NotificationLogRepository, apply_schema
from app.services.notifier import build_provider
from app.tracing import TraceIdFilter, start as start_tracing


async def main() -> None:
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s trace=%(trace_id)s %(message)s"
    )
    for handler in logging.getLogger().handlers:
        handler.addFilter(TraceIdFilter())
    start_tracing()
    pool = await asyncpg.create_pool(config.DATABASE_URL)
    redis = Redis.from_url(config.REDIS_URL, decode_responses=True)
    try:
        await apply_schema(pool)
        consumer = BookingEventsConsumer(
            redis, NotificationLogRepository(pool), build_provider(config.EMAIL_PROVIDER)
        )
        await consumer.ensure_group()
        logging.info("consuming %s as %s/%s", config.STREAM, config.CONSUMER_GROUP, config.CONSUMER_NAME)
        while True:
            try:
                await consumer.run_once()
            except Exception:
                logging.exception("consumer loop error; retrying in 5s")
                await asyncio.sleep(5)
    finally:
        await redis.aclose()
        await pool.close()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
