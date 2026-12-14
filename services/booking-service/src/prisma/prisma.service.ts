import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { rlsContext } from './rls.js';

/**
 * Reads the Postgres schema from DATABASE_URL's ?schema= parameter so the
 * Prisma CLI (migrations) and the runtime client always agree on it.
 * Defaults to "bookings", the schema this service owns.
 */
export function resolveDbSchema(databaseUrl: string): string {
  return new URL(databaseUrl).searchParams.get('schema') ?? 'bookings';
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    const databaseUrl = config.get<string>('DATABASE_URL');
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }

    const adapter = new PrismaPg(
      { connectionString: databaseUrl },
      { schema: resolveDbSchema(databaseUrl) },
    );
    super({ adapter });
  }

  /**
   * Use this for all model queries. Each query runs in its own short transaction
   * that first sets app.tenant_id / app.internal for the row-level security policies.
   * Outside a request context it fails closed instead of running unscoped.
   */
  readonly db = this.$extends({
    query: {
      $allModels: {
        $allOperations: async ({ args, query }) => {
          const ctx = rlsContext.getStore();
          if (!ctx) throw new Error('Database query outside a request (RLS) context');
          const [, result] = await this.$transaction([
            this.$executeRaw`SELECT set_config('app.tenant_id', ${ctx.tenantId ?? ''}, true), set_config('app.internal', ${ctx.internal ? 'on' : 'off'}, true)`,
            query(args),
          ]);
          return result;
        },
      },
    },
  });

  async onModuleInit() {
    await this.$connect();
    this.logger.log('PostgreSQL connected');
    // A superuser or BYPASSRLS role silently ignores every policy.
    const [role] = await this.$queryRaw<{ rolsuper: boolean; rolbypassrls: boolean }[]>`
      SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`;
    if (role?.rolsuper || role?.rolbypassrls) {
      this.logger.warn(
        'Connected as a role that bypasses row-level security; set DATABASE_URL to the travelcloud_app role',
      );
    }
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