import { AsyncLocalStorage } from 'node:async_hooks';
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';

/**
 * Who the current request acts for. Postgres row-level security policies read
 * these values (app.tenant_id / app.internal) on every query, so a query that
 * forgets its tenant filter still only sees the caller's rows.
 */
export type RlsContext = { tenantId?: string; internal?: boolean };

export const rlsContext = new AsyncLocalStorage<RlsContext>();

const RLS_INTERNAL = 'rls:internal';
/** Service-to-service routes that must act across tenants (guarded separately). */
export const RlsInternal = () => SetMetadata(RLS_INTERNAL, true);

/** Runs each request inside its tenant context, taken from the verified JWT only. */
@Injectable()
export class RlsInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{ user?: { tenantId?: string } }>();
    const ctx: RlsContext = {
      tenantId: req.user?.tenantId,
      internal: this.reflector.getAllAndOverride<boolean>(RLS_INTERNAL, [
        context.getHandler(),
        context.getClass(),
      ]),
    };
    // Subscribe inside run() so the handler and everything it awaits see the context.
    return new Observable((subscriber) =>
      rlsContext.run(ctx, () => next.handle().subscribe(subscriber)),
    );
  }
}
