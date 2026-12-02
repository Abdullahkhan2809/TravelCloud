
import {
  Controller,
  Get,
  Patch,
  Body,
  UseGuards,
} from '@nestjs/common';

import { AgenciesService } from './agencies.service.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';

import { CurrentUser} from '../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';

import { MembershipRole } from '../generated/prisma/enums.js';
import { UpdateAgencyDto } from './dto/update-agency.dto.js';

@Controller('agencies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AgenciesController {
  constructor(
    private readonly agenciesService: AgenciesService,
  ) {}

  @Get('current')
  getCurrentAgency(
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.agenciesService.getCurrentAgency(
      user.tenantId,
    );
  }

  @Patch('current')
  @Roles(
    MembershipRole.OWNER,
    MembershipRole.ADMIN,
  )
  updateCurrentAgency(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAgencyDto,
  ) {
    return this.agenciesService.updateCurrentAgency(
      user.tenantId,
      dto,
    );
  }
}
