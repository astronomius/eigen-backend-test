import { Test, TestingModule } from '@nestjs/testing';
import {
  NestFastifyApplication,
  FastifyAdapter,
} from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import Redis from 'ioredis';

describe('Rate Limiter Feature (e2e)', () => {
  let app: NestFastifyApplication;
  let redisClient: Redis;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    redisClient = app.get<Redis>('REDIS_CLIENT');
  });

  beforeEach(async () => {
    // Clear Redis keys to start fresh for each test
    await redisClient.flushall();
  });

  afterAll(async () => {
    await redisClient.flushall();
    await app.close();
  });

  describe('Sliding Window Rate Limiting - AUTH Tier', () => {
    it('should allow 5 consecutive login requests, but block the 6th with HTTP 429', async () => {
      // Send 5 login requests (will fail with 401 because credentials are fake, but they should be allowed by rate limiter)
      for (let i = 0; i < 5; i++) {
        const res = await request(app.getHttpServer())
          .post('/auth/login')
          .set('x-test-rate-limit', 'true')
          .send({
            email: 'nonexistent@example.com',
            password: 'somepassword123',
          });

        expect(res.status).toBe(401);
        expect(res.headers).toHaveProperty('x-ratelimit-limit');
        expect(res.headers).toHaveProperty('x-ratelimit-remaining');
        expect(res.headers).toHaveProperty('x-ratelimit-reset');

        const limit = Number(res.headers['x-ratelimit-limit']);
        const remaining = Number(res.headers['x-ratelimit-remaining']);
        expect(limit).toBe(5);
        expect(remaining).toBe(5 - 1 - i);
      }

      // The 6th login request should be rate-limited (HTTP 429)
      const blockedRes = await request(app.getHttpServer())
        .post('/auth/login')
        .set('x-test-rate-limit', 'true')
        .send({
          email: 'nonexistent@example.com',
          password: 'somepassword123',
        });

      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.message).toBe('Too Many Requests');
      expect(blockedRes.headers).toHaveProperty('retry-after');
      expect(blockedRes.headers['x-ratelimit-remaining']).toBe('0');

      const retryAfter = Number(blockedRes.headers['retry-after']);
      expect(retryAfter).toBeGreaterThan(0);
      expect(retryAfter).toBeLessThanOrEqual(60);
    });
  });
});
