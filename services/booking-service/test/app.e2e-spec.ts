import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('booking-service (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  it('GET /health/live', () => {
    return request(app.getHttpServer()).get('/health/live').expect(200);
  });

  it('POST /bookings without an Idempotency-Key is rejected', () => {
    return request(app.getHttpServer()).post('/bookings').send({}).expect(400);
  });

  it('GET /bookings needs an agency token', () => {
    return request(app.getHttpServer()).get('/bookings').expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
