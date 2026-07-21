import { Injectable, Inject } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RateLimiterService {
  constructor(
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  async isRateLimited(
    key: string,
    now: number,
    windowMs: number,
    limit: number,
    member: string,
  ): Promise<{ allowed: boolean; remaining: number; resetDelayMs: number }> {
    const script = `
      local key = KEYS[1]
      local now = tonumber(ARGV[1])
      local window = tonumber(ARGV[2])
      local limit = tonumber(ARGV[3])
      local member = ARGV[4]

      redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
      local count = redis.call('ZCARD', key)

      if count < limit then
          redis.call('ZADD', key, now, member)
          redis.call('EXPIRE', key, math.ceil(window / 1000))
          return {1, limit - count - 1, 0}
      else
          local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
          local reset = 0
          if oldest[2] then
              reset = math.max(0, tonumber(oldest[2]) + window - now)
          end
          return {0, 0, reset}
      end
    `;

    const result = await this.redis.eval(
      script,
      1,
      key,
      now.toString(),
      windowMs.toString(),
      limit.toString(),
      member,
    ) as [number, number, number];

    return {
      allowed: result[0] === 1,
      remaining: result[1],
      resetDelayMs: result[2],
    };
  }
}
