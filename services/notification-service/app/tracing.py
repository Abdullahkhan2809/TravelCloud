"""SkyWalking agent for the worker and the health API.

Starts only when SW_AGENT_COLLECTOR_BACKEND_SERVICES is set (Kubernetes), so tests and local runs
need neither the agent nor an OAP server. The agent is imported lazily for the same reason.
"""

import logging
import os
from contextlib import contextmanager
from contextvars import ContextVar

ENABLED = bool(os.getenv("SW_AGENT_COLLECTOR_BACKEND_SERVICES"))

# Trace id of the event being handled, for log lines ("-" outside one).
trace_id: ContextVar[str] = ContextVar("trace_id", default="-")


class TraceIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.trace_id = trace_id.get()
        return True


def start() -> None:
    if ENABLED:
        from skywalking import agent

        agent.start()


@contextmanager
def consume_span(stream: str, fields: dict):
    """Entry span for one stream message, continuing the booking trace from its sw8 field."""
    if not ENABLED:
        yield
        return
    from skywalking import Component, Layer
    from skywalking.trace.carrier import Carrier
    from skywalking.trace.context import get_context

    carrier = Carrier()
    for item in carrier:
        if item.key in fields:
            item.val = fields[item.key]
    with get_context().new_entry_span(op=f"redis/{stream}", carrier=carrier) as span:
        span.layer = Layer.MQ
        span.component = Component.Redis
        token = trace_id.set(str(span.context.segment.related_traces[0]))
        try:
            yield
        finally:
            trace_id.reset(token)
