import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PackagesService } from '../packages/packages.service.js';
import { InternalApiKeyGuard } from './internal-api-key.guard.js';
import { SeatsDto } from './seats.dto.js';
import { RlsInternal } from '../prisma/rls.js';

/** Not for browsers: only booking-service calls these, with the internal key. */
@Controller('internal/packages')
@UseGuards(InternalApiKeyGuard)
@RlsInternal()
export class InternalPackagesController {
  constructor(private readonly packages: PackagesService) {}

  @Post(':packageId/reserve')
  @HttpCode(200)
  reserve(
    @Param('packageId', new ParseUUIDPipe()) packageId: string,
    @Body() { seats }: SeatsDto,
  ) {
    return this.packages.reserveSeats(packageId, seats);
  }

  @Post(':packageId/release')
  @HttpCode(204)
  release(
    @Param('packageId', new ParseUUIDPipe()) packageId: string,
    @Body() { seats }: SeatsDto,
  ) {
    return this.packages.releaseSeats(packageId, seats);
  }
}
