import { Module } from '@nestjs/common';
import { AgenciesController } from './agencies.controller.js';
import { AgenciesService } from './agencies.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../common/guards/roles.guard.js';

@Module({
  imports:[PrismaModule],
  controllers: [AgenciesController],
  providers: [AgenciesService, RolesGuard]
})
export class AgenciesModule {}
