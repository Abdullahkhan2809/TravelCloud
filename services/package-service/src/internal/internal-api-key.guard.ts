import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

/** Service-to-service calls (booking-service) authenticate with a shared key. */
@Injectable()
export class InternalApiKeyGuard implements CanActivate {
  private readonly expected: Buffer;

  constructor(config: ConfigService) {
    const key = config.get<string>('INTERNAL_API_KEY');
    if (!key) throw new Error('INTERNAL_API_KEY is not configured');
    this.expected = sha256(key);
  }

  canActivate(context: ExecutionContext): boolean {
    const provided = context
      .switchToHttp()
      .getRequest()
      .headers['x-internal-api-key'];
    // Hashing first gives equal-length buffers, so the comparison is constant-time.
    if (
      typeof provided !== 'string' ||
      !timingSafeEqual(sha256(provided), this.expected)
    ) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
