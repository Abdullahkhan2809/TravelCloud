import os
import socket
from pathlib import Path

from dotenv import load_dotenv

# The service's own .env, whatever the working directory; real env vars still win.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

# Plain libpq URL (no Prisma-style ?schema=); tables live in the "notifications" schema.
DATABASE_URL = os.environ["DATABASE_URL"]
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

STREAM = os.getenv("BOOKING_EVENTS_STREAM", "booking-events")
DEAD_LETTER_STREAM = os.getenv("BOOKING_EVENTS_DLQ", f"{STREAM}-dlq")
CONSUMER_GROUP = os.getenv("CONSUMER_GROUP", "notification-service")
CONSUMER_NAME = os.getenv("CONSUMER_NAME", socket.gethostname())

MAX_ATTEMPTS = int(os.getenv("MAX_DELIVERY_ATTEMPTS", "5"))
# A failed message is left pending and reclaimed after this long.
RETRY_DELAY_MS = int(os.getenv("RETRY_DELAY_MS", "10000"))

EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "console")
