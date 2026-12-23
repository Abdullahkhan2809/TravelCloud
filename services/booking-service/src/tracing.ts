// SkyWalking agent. Imported first in main.ts so it patches http, pg and ioredis before Nest loads them.
// Starts only when SW_AGENT_COLLECTOR_BACKEND_SERVICES is set (Kubernetes); next to nothing happens otherwise.
import { ConsoleLogger } from '@nestjs/common';
import sw from 'skywalking-backend-js';
import { Component } from 'skywalking-backend-js/lib/trace/Component.js';
// Generated protobuf code: Node sees no named exports in it, so take it as a default import.
import tracingPb from 'skywalking-backend-js/lib/proto/language-agent/Tracing_pb.js';

const { SpanLayer } = tracingPb;
const enabled = Boolean(process.env.SW_AGENT_COLLECTOR_BACKEND_SERVICES);
if (enabled) sw.default.start();

/** Trace id of the request being handled, or "-". */
export const traceId = () => sw.ContextManager.currentSpan?.context.traceId() ?? '-';

/** Nest's console logger with the trace id on every line, to find a log line's trace in SkyWalking. */
export class TraceLogger extends ConsoleLogger {
  protected formatPid(pid: number) {
    return `[Nest] ${pid}  trace=${traceId()} - `;
  }
}

/**
 * Runs an outbound call in a SkyWalking exit span. `call` gets the trace headers (sw8...) to send
 * with the request or message, so the next service continues the same trace.
 */
export async function traced<T>(
  operation: string,
  peer: string,
  kind: 'http' | 'redis',
  call: (headers: Record<string, string>) => Promise<T>,
): Promise<T> {
  if (!enabled) return call({});
  const component = kind === 'http' ? Component.HTTP : Component.REDIS;
  const span = sw.ContextManager.current.newExitSpan(operation, component);
  span.start();
  span.component = component;
  span.layer = kind === 'http' ? SpanLayer.HTTP : SpanLayer.MQ;
  span.peer = peer;
  const headers = Object.fromEntries(span.inject().items.map((item) => [item.key, item.value]));
  const pending = call(headers);
  span.async();
  try {
    return await pending;
  } catch (error) {
    span.error(error as Error);
    throw error;
  } finally {
    span.resync();
    span.stop();
  }
}

// shortcut: native fetch is not instrumented by skywalking-backend-js 0.9, so outbound HTTP goes through
// traced(); drop it if a later agent version adds a fetch/undici plugin.
