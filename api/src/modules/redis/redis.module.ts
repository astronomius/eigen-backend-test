import { Module, Global, Inject, OnApplicationShutdown } from '@nestjs/common';
import Redis from 'ioredis';
import { RedisCacheService } from '../../infra/services/redis-cache.service';

@Global()
@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: () => {
        const url = process.env.REDIS_URL || 'redis://localhost:6379';
        return new Redis(url, {
          maxRetriesPerRequest: null,
          enableReadyCheck: true,
        });
      },
    },
    {
      provide: 'ICacheService',
      useClass: RedisCacheService,
    }
  ],
  exports: ['REDIS_CLIENT', 'ICacheService'],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(
    @Inject('REDIS_CLIENT') private readonly redisClient: Redis
  ) {}

  async onApplicationShutdown() {
    await this.redisClient.quit();
  }
}
