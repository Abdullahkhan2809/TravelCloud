import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator.js';
import { PublicListPackagesQueryDto } from './dto/list-packages-query.dto.js';
import { PackagesService } from './packages.service.js';

/** Customer-facing catalogue. No token needed; PUBLISHED packages only. */
@Public()
@Controller('public/packages')
export class PublicPackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Get()
  list(@Query() query: PublicListPackagesQueryDto) {
    return this.packages.listPublic(query);
  }

  @Get(':packageId')
  findOne(@Param('packageId', ParseUUIDPipe) id: string) {
    return this.packages.findPublic(id);
  }
}
