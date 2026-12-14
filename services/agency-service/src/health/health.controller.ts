import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready() {
    if (!(await this.prisma.isHealthy())) {
      throw new ServiceUnavailableException({ status: 'down', database: 'down' });
    }
    return { status: 'ok', database: 'up' };
  }
}
