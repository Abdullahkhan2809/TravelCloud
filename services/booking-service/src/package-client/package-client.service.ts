import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { traced } from '../tracing.js';

export interface ReservedPackage {
  packageId: string;
  tenantId: string;
  title: string;
  price: string;
  currency: string;
  startDate: string;
  seatsRemaining: number;
}

const TIMEOUT_MS = 3000;

/** Calls package-service's internal seat endpoints. */
@Injectable()
export class PackageClient {
  private readonly logger = new Logger(PackageClient.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(config: ConfigService) {
    this.baseUrl = config.getOrThrow<string>('PACKAGE_SERVICE_URL');
    this.apiKey = config.getOrThrow<string>('INTERNAL_API_KEY');
  }

  async reserve(packageId: string, seats: number): Promise<ReservedPackage> {
    const res = await this.call(packageId, 'reserve', seats);
    if (res.status === 404) {
      throw new NotFoundException('Package not found or not open for booking');
    }
    if (res.status === 409) {
      throw new ConflictException('Not enough seats available');
    }
    if (!res.ok) throw this.unavailable(`reserve returned ${res.status}`);
    return (await res.json()) as ReservedPackage;
  }

  async release(packageId: string, seats: number): Promise<void> {
    const res = await this.call(packageId, 'release', seats);
    if (!res.ok) throw this.unavailable(`release returned ${res.status}`);
  }

  private async call(packageId: string, action: string, seats: number) {
    // The operation name leaves out the package id, so SkyWalking groups the calls by endpoint.
    const operation = `/internal/packages/{packageId}/${action}`;
    try {
      return await traced(operation, new URL(this.baseUrl).host, 'http', (trace) =>
        fetch(`${this.baseUrl}/internal/packages/${packageId}/${action}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-api-key': this.apiKey,
            ...trace,
          },
          body: JSON.stringify({ seats }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
      );
    } catch (error) {
      throw this.unavailable(String(error));
    }
  }

  private unavailable(reason: string) {
    this.logger.error(`package-service call failed: ${reason}`);
    return new ServiceUnavailableException('Package service unavailable');
  }
}
