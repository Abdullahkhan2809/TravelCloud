import asyncio
import json

from app.consumers.booking_events import BookingEventsConsumer

EVENT = {
    "eventId": "11111111-1111-4111-8111-111111111111",
    "type": "booking.created",
    "version": 1,
    "booking": {
        "id": "22222222-2222-4222-8222-222222222222",
        "tenantId": "33333333-3333-4333-8333-333333333333",
        "packageId": "44444444-4444-4444-8444-444444444444",
        "packageTitle": "Hunza Valley Escape",
        "customerName": "Sara",
        "customerEmail": "sara@example.com",
        "seats": 2,
        "totalPrice": "170001",
        "currency": "PKR",
        "status": "PENDING",
    },
}
FIELDS = {"event": json.dumps(EVENT)}


class FakeRepo:
    """Mimics the atomic upsert: None once SENT or DEAD."""

    def __init__(self):
        self.rows = {}

    async def begin_attempt(self, event, channel, recipient):
        row = self.rows.setdefault((event["eventId"], channel), {"status": "PENDING", "attempts": 0})
        if row["status"] in ("SENT", "DEAD"):
            return None
        row["attempts"] += 1
        return row["attempts"]

    async def mark_sent(self, event_id, channel):
        self.rows[(event_id, channel)]["status"] = "SENT"

    async def mark_failed(self, event_id, channel, error, dead):
        self.rows[(event_id, channel)].update(status="DEAD" if dead else "FAILED", error=error)


class FakeProvider:
    def __init__(self, failures=0):
        self.failures = failures
        self.sent = []

    async def send(self, email):
        if self.failures:
            self.failures -= 1
            raise RuntimeError("smtp down")
        self.sent.append(email)


class FakeRedis:
    def __init__(self):
        self.added = []

    async def xadd(self, stream, fields):
        self.added.append((stream, fields))


def make(failures=0, max_attempts=3):
    repo, provider, redis = FakeRepo(), FakeProvider(failures), FakeRedis()
    return BookingEventsConsumer(redis, repo, provider, max_attempts), repo, provider, redis


def test_sends_customer_email_once():
    consumer, repo, provider, _ = make()
    assert asyncio.run(consumer.handle(FIELDS)) == "sent"
    assert provider.sent[0].to == "sara@example.com"
    assert "Hunza Valley Escape" in provider.sent[0].subject
    # Redelivery of the same event must not send a second email.
    assert asyncio.run(consumer.handle(FIELDS)) == "duplicate"
    assert len(provider.sent) == 1


def test_retries_then_succeeds():
    consumer, repo, provider, _ = make(failures=2)
    assert asyncio.run(consumer.handle(FIELDS)) == "retry"
    assert asyncio.run(consumer.handle(FIELDS)) == "retry"
    assert asyncio.run(consumer.handle(FIELDS)) == "sent"
    assert repo.rows[(EVENT["eventId"], "email")]["attempts"] == 3


def test_dead_letters_after_max_attempts():
    consumer, repo, provider, redis = make(failures=10, max_attempts=3)
    outcomes = [asyncio.run(consumer.handle(FIELDS)) for _ in range(4)]
    assert outcomes == ["retry", "retry", "dead", "duplicate"]
    assert repo.rows[(EVENT["eventId"], "email")]["status"] == "DEAD"
    assert redis.added[0][0].endswith("-dlq")


def test_malformed_event_is_dead_lettered_not_retried():
    consumer, _, provider, redis = make()
    assert asyncio.run(consumer.handle({"event": "{not json"})) == "dead"
    assert len(redis.added) == 1 and provider.sent == []


def test_unknown_event_type_is_ignored():
    consumer, _, provider, _ = make()
    other = {"event": json.dumps({**EVENT, "type": "booking.archived"})}
    assert asyncio.run(consumer.handle(other)) == "ignored"
    assert provider.sent == []
