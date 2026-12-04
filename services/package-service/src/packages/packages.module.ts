import { Module } from '@nestjs/common';
import { PackagesController } from './packages.controller.js';
import { PublicPackagesController } from './public-packages.controller.js';
import { PackagesRepository } from './packages.repository.js';
import { PackagesService } from './packages.service.js';

@Module({
  controllers: [PackagesController, PublicPackagesController],
  providers: [PackagesService, PackagesRepository],
})
export class PackagesModule {}
