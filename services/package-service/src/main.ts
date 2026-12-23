// First import: the SkyWalking agent has to patch modules before Nest loads them.
import { TraceLogger } from './tracing.js';
import { NestFactory } from '@nestjs/core';
import { AppModule, } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: new TraceLogger() });
  // Close the server and DB pool on SIGTERM, so a rolling update drops no requests.
  app.enableShutdownHooks();
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist:true,
      transform:true
    })
  )
  await app.listen(process.env.PORT ?? 3002);
}
await bootstrap();
