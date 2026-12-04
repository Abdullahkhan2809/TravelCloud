import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CreatePackageDto } from './dto/create-package.dto.js';
import { UpdatePackageDto } from './dto/update-package.dto.js';
import { ListPackagesQueryDto } from './dto/list-packages-query.dto.js';
import { PackagesService } from './packages.service.js';

/**
 * Agency management routes. All require a valid agency-service token
 * (global JwtAuthGuard). Tenant comes from the token only.
 *
 * Any member can draft and edit; only OWNER/ADMIN can publish, unpublish
 * or delete.
 */
@Controller('packages')
export class PackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePackageDto) {
    return this.packages.create(user, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListPackagesQueryDto) {
    return this.packages.list(user, query);
  }

  @Get(':packageId')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('packageId', ParseUUIDPipe) id: string,
  ) {
    return this.packages.findOne(user, id);
  }

  @Patch(':packageId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('packageId', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePackageDto,
  ) {
    return this.packages.update(user, id, dto);
  }

  @Delete(':packageId')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('packageId', ParseUUIDPipe) id: string,
  ) {
    return this.packages.remove(user, id);
  }

  @Post(':packageId/publish')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  publish(
    @CurrentUser() user: AuthUser,
    @Param('packageId', ParseUUIDPipe) id: string,
  ) {
    return this.packages.publish(user, id);
  }

  @Post(':packageId/unpublish')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  unpublish(
    @CurrentUser() user: AuthUser,
    @Param('packageId', ParseUUIDPipe) id: string,
  ) {
    return this.packages.unpublish(user, id);
  }
}
