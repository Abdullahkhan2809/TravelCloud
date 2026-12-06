import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

/**
 * Lets anonymous requests through (request.user stays undefined) but still
 * rejects a token that is present and invalid.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<T>(err: unknown, user: T, info: unknown): T {
    if (info instanceof Error && info.message === 'No auth token') {
      return undefined as T;
    }
    return super.handleRequest(err, user, info, undefined as never);
  }
}
