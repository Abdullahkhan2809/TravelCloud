import {ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import {JwtService} from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { PrismaService} from '../prisma/prisma.service.js';
import { MembershipRole } from '../generated/prisma/enums.js';

import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
@Injectable()
export class AuthService {
    constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

    // Register a new agency and its owner
  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const existingAgency = await this.prisma.agency.findUnique({
      where: { slug: dto.agencySlug },
    });

    if (existingAgency) {
      throw new ConflictException('Agency slug already taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      // All three records are created atomically.
      const result = await this.prisma.$transaction(async (tx) => {
        const agency = await tx.agency.create({
          data: {
            name: dto.agencyName,
            slug: dto.agencySlug,
            contactEmail: dto.email,
          },
        });

        const user = await tx.user.create({
          data: {
            name: dto.ownerName,
            email: dto.email,
            passwordHashed: passwordHash,
          },
        });

        const membership = await tx.agencyMemberShip.create({
          data: {
            userId: user.id,
            agencyId: agency.id,
            role: MembershipRole.OWNER,
          },
        });

        return { agency, user, membership };
      });

      const accessToken = await this.generateToken(
        result.user.id,
        result.agency.id,
        result.membership.role,
      );

      return {
        message: 'Agency registered successfully',
        accessToken,
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
        },
        agency: {
          id: result.agency.id,
          name: result.agency.name,
          slug: result.agency.slug,
        },
        role: result.membership.role,
      };
    } catch (error) {
      // Handles duplicate values caused by concurrent requests.
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Email or agency slug already exists',
        );
      }

      throw error;
    }
  }

  // Login an existing user into a selected agency
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        memberships: {
          include: {
            agency: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials or agency');
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHashed,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials or agency');
    }

    const membership = user.memberships.find(
      (item) => item.agency.slug === dto.agencySlug,
    );

    if (!membership) {
      throw new UnauthorizedException('Invalid credentials or agency');
    }

    const accessToken = await this.generateToken(
      user.id,
      membership.agencyId,
      membership.role,
    );

    return {
      message: 'Login successful',
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
      agency: {
        id: membership.agency.id,
        name: membership.agency.name,
        slug: membership.agency.slug,
      },
      role: membership.role,
    };
  }

  private async generateToken(
    userId: string,
    agencyId: string,
    role: MembershipRole,
  ) {
    return this.jwtService.signAsync({
      sub: userId,
      tenantId: agencyId,
      role,
    });
}
}
