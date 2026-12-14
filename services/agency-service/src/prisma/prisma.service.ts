import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    constructor(){
        const adapter= new PrismaPg({
               connectionString:process.env.DATABASE_URL!, 
        });
        super({adapter});
    }
     async onModuleInit() {
    await this.$connect();
    console.log('PostgreSQL connected successfully');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /** Used by the readiness probe. */
  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
