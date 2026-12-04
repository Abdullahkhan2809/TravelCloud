import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// @Global() must be a decorator on the class. A bare `Global();` call
// (as in agency-service) does nothing.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
