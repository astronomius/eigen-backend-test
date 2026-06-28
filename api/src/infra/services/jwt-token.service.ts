import { Injectable, Inject, forwardRef, OnModuleDestroy } from '@nestjs/common';
import { ITokenService } from '@application/common/ports/token-service.interface';
import type { IUserRepository } from '@application/user/ports/user.repository.interface';
import * as jwt from 'jsonwebtoken';
import Redis from 'ioredis';
import { randomUUID } from 'crypto';

@Injectable()
export class JwtTokenService implements ITokenService, OnModuleDestroy {
  private readonly redis: Redis;
  private readonly jwtSecret: string;
  private readonly refreshTtl = 7 * 24 * 60 * 60; // 7 days in seconds

  constructor(
    @Inject('IUserRepository')
    private readonly userRepository: IUserRepository,
  ) {
    this.redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
    this.jwtSecret = process.env.JWT_SECRET || 'supersecret';
  }

  async generateAccessToken(userId: string, role: string): Promise<string> {
    const user = await this.userRepository.findById(userId);
    const username = user ? user.username : '';

    const payload = {
      sub: userId,
      username,
      role,
    };

    return jwt.sign(payload, this.jwtSecret, { expiresIn: '15m' });
  }

  async generateRefreshToken(): Promise<string> {
    return randomUUID();
  }

  async saveRefreshToken(userId: string, token: string): Promise<void> {
    const key = `refresh:${userId}:${token}`;
    await this.redis.set(key, '1', 'EX', this.refreshTtl);
  }

  async validateRefreshToken(userId: string, token: string): Promise<boolean> {
    const key = `refresh:${userId}:${token}`;
    const result = await this.redis.get(key);
    return result === '1';
  }

  async invalidateRefreshToken(userId: string, token: string): Promise<void> {
    const key = `refresh:${userId}:${token}`;
    await this.redis.del(key);
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }
}
