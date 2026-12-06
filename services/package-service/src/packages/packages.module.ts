import { Module } from '@nestjs/common';
import { PackagesController } from './packages.controller.js';
import { PackagesService } from './packages.service.js';
import { InternalPackagesController } from '../internal/internal-packages.controller.js';

@Module({
  controllers: [PackagesController, InternalPackagesController],
  providers: [PackagesService],
})
export class PackagesModule {}
