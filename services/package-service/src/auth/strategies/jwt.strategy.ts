import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import {
  ExtractJwt,
  Strategy,
  StrategyOptionsWithoutRequest,
} from 'passport-jwt';

import {
  AGENCY_ROLES,
  AgencyJwtPayload,
  AgencyRole,
  AuthUser,
} from '../auth-user.js';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Verifies access tokens issued by agency-service. This service never issues
 * tokens; it only checks the signature, expiry and claim shape, then derives
 * the tenant from the verified `tenantId` claim.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    const secret = config.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const options: StrategyOptionsWithoutRequest = {
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      // Pin the algorithm so a token signed with anything else is rejected.
      algorithms: ['HS256'],
    };
    const issuer = config.get<string>('JWT_ISSUER');
    const audience = config.get<string>('JWT_AUDIENCE');
    if (issuer) options.issuer = issuer;
    if (audience) options.audience = audience;

    super(options);
  }

  validate(payload: AgencyJwtPayload): AuthUser {
    return toAuthUser(payload);
  }
}

export function toAuthUser(payload: AgencyJwtPayload): AuthUser {
  const { sub, tenantId, role } = payload ?? {};
  if (
    typeof sub !== 'string' ||
    typeof tenantId !== 'string' ||
    !UUID_RE.test(sub) ||
    !UUID_RE.test(tenantId) ||
    !AGENCY_ROLES.includes(role as AgencyRole)
  ) {
    throw new UnauthorizedException('Invalid token claims');
  }
  return { userId: sub, tenantId, role: role as AgencyRole };
}
