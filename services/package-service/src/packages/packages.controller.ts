import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PackagesService } from './packages.service.js';
import { CreatePackageDto } from './dto/create-package.dto.js';
import { UpdatePackageDto } from './dto/update-package.dto.js';
import { ListPackagesDto } from './dto/list-packages.dto.js';
import {
  JwtAuthGuard,
  OptionalJwtAuthGuard,
} from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';

const PackageId = () => Param('packageId', new ParseUUIDPipe());

@Controller('packages')
export class PackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePackageDto,
  ) {
    return this.packages.create(user.tenantId, dto);
  }

  @Get()
  listPublished(@Query() query: ListPackagesDto) {
    return this.packages.listPublished(query);
  }

  // Declared before :packageId so "mine" is not parsed as an id.
  @Get('mine')
  @UseGuards(JwtAuthGuard)
  listMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPackagesDto,
  ) {
    return this.packages.listForTenant(user.tenantId, query);
  }

  @Get(':packageId')
  @UseGuards(OptionalJwtAuthGuard)
  findOne(
    @PackageId() packageId: string,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.packages.findOne(packageId, user?.tenantId);
  }

  @Get(':packageId/availability')
  @UseGuards(OptionalJwtAuthGuard)
  availability(
    @PackageId() packageId: string,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.packages.availability(packageId, user?.tenantId);
  }

  @Patch(':packageId')
  @UseGuards(JwtAuthGuard)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @PackageId() packageId: string,
    @Body() dto: UpdatePackageDto,
  ) {
    return this.packages.update(user.tenantId, packageId, dto);
  }

  @Post(':packageId/publish')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @PackageId() packageId: string,
  ) {
    return this.packages.publish(user.tenantId, packageId);
  }

  @Post(':packageId/unpublish')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  unpublish(
    @CurrentUser() user: AuthenticatedUser,
    @PackageId() packageId: string,
  ) {
    return this.packages.unpublish(user.tenantId, packageId);
  }

  @Delete(':packageId')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @PackageId() packageId: string,
  ) {
    return this.packages.remove(user.tenantId, packageId);
  }
}
