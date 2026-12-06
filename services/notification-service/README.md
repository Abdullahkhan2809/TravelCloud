# notification-service (FastAPI, port 3004)

Consumes booking events from the Redis Stream `booking-events` and emails the
customer (console provider locally). Every delivery attempt is recorded in
`notifications.notification_logs`.

## Setup

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows
cp .env.example .env                                      # then fill in DATABASE_URL
```

## Run

Two processes, same code:

```bash
.venv/Scripts/python -m app.worker                          # queue consumer
.venv/Scripts/python -m uvicorn app.main:app --port 3004    # /health/live, /health/ready
```

## Test

```bash
.venv/Scripts/python -m pytest -q
```

## Delivery guarantees

- At-least-once: a message is acked only after it is handled.
- Idempotent: one log row per (event, channel); a redelivered event that was
  already sent is skipped.
- Retries: a failed send stays pending and is reclaimed after `RETRY_DELAY_MS`.
- Dead letter: after `MAX_DELIVERY_ATTEMPTS`, or immediately for a malformed
  event, the message is copied to `booking-events-dlq` and acked.
