import logging
from dataclasses import dataclass

logger = logging.getLogger("notification-service.email")


@dataclass
class Email:
    to: str
    subject: str
    body: str


def render(event: dict) -> Email | None:
    """Builds the customer email for a booking event, or None for other events."""
    b = event["booking"]
    greeting = f"Hi {b['customerName']},\n\n"
    details = (
        f"\n\nPackage: {b['packageTitle']}\nSeats: {b['seats']}\n"
        f"Total: {b['totalPrice']} {b['currency']}\nBooking ID: {b['id']}\n"
    )
    match event["type"]:
        case "booking.created":
            subject = f"We received your booking for {b['packageTitle']}"
            text = "Your booking request was received. The agency will confirm it soon."
        case "booking.confirmed":
            subject = f"Your booking for {b['packageTitle']} is confirmed"
            text = "Good news: your booking is confirmed."
        case "booking.cancelled":
            subject = f"Your booking for {b['packageTitle']} was cancelled"
            text = "Your booking has been cancelled."
        case _:
            return None
    return Email(to=b["customerEmail"], subject=subject, body=greeting + text + details)


class ConsoleEmailProvider:
    """Local development provider: prints the email instead of sending it."""

    async def send(self, email: Email) -> None:
        logger.info("EMAIL to=%s subject=%r\n%s", email.to, email.subject, email.body)


def build_provider(name: str):
    if name == "console":
        return ConsoleEmailProvider()
    raise ValueError(f"Unknown EMAIL_PROVIDER {name!r}")
