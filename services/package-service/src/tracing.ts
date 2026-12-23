// SkyWalking agent. Imported first in main.ts so it patches http, pg and ioredis before Nest loads them.
// Starts only when SW_AGENT_COLLECTOR_BACKEND_SERVICES is set (Kubernetes); next to nothing happens otherwise.
import { ConsoleLogger } from '@nestjs/common';
import sw from 'skywalking-backend-js';

if (process.env.SW_AGENT_COLLECTOR_BACKEND_SERVICES) sw.default.start();

/** Trace id of the request being handled, or "-". */
export const traceId = () => sw.ContextManager.currentSpan?.context.traceId() ?? '-';

/** Nest's console logger with the trace id on every line, to find a log line's trace in SkyWalking. */
export class TraceLogger extends ConsoleLogger {
  protected formatPid(pid: number) {
    return `[Nest] ${pid}  trace=${traceId()} - `;
  }
}
