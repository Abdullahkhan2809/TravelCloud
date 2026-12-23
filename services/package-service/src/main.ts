// First import: the SkyWalking agent has to patch modules before Nest loads them.
import { TraceLogger } from './tracing.js';
import { NestFactory } from '@nestjs/core';
import { AppModule, } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: new TraceLogger() });
  // Close the server and DB pool on SIGTERM, so a rolling update drops no requests.
  app.enableShutdownHooks();
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' });
  // Which deployment answered (v1 or the v2 canary), so the 90/10 split can be counted.
  app.use((_req: Request, res: Response, next: NextFunction) => { res.setHeader('x-app-version', process.env.APP_VERSION ?? 'v1'); next(); });
  // Phase 7 experiments: a fault inside the upstream (not injected by the mesh), so runs with and without
  // Istio face the same failure. FAULT=delay|error hits FAULT_PERCENT of requests; unset = off. Probes are spared.
  const fault = process.env.FAULT, faultPercent = Number(process.env.FAULT_PERCENT ?? 0);
  const faultDelayMs = Number(process.env.FAULT_DELAY_MS ?? 2500);
  if (fault === 'delay' || fault === 'error') {
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/health') || Math.random() * 100 >= faultPercent) return next();
      if (fault === 'error') { res.status(503).json({ error: 'injected fault' }); return; }
      setTimeout(next, faultDelayMs);
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist:true,
      transform:true
    })
  )
  await app.listen(process.env.PORT ?? 3002);
}
await bootstrap();
