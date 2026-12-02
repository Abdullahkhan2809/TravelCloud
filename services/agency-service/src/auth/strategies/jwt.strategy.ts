
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: {
    sub: string;
    tenantId: string;
  }) {
    const membership =
      await this.prisma.agencyMemberShip.findUnique({
        where: {
          userId_agencyId: {
            userId: payload.sub,
            agencyId: payload.tenantId,
          },
        },
        select: {
          userId: true,
          agencyId: true,
          role: true,
        },
      });

    if (!membership) {
      throw new UnauthorizedException(
        'Your agency membership is no longer valid',
      );
    }

    return {
      userId: membership.userId,
      tenantId: membership.agencyId,
      role: membership.role,
    };
  }
}
