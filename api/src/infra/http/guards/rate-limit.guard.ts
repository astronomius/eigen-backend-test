import {
  CanActivate,
  ExecutionContext,
  Injectable,
  HttpException,
  HttpStatus,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { randomUUID } from 'crypto';
import { RateLimiterService } from '../../services/rate-limiter.service';
import { RATE_LIMIT_KEY, RateLimitOptions } from '../../security/rate-limit.decorator';
import type { ITokenService } from '@application/common/ports/token-service.interface';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimiterService: RateLimiterService,
    @Inject('ITokenService')
    private readonly tokenService: ITokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const config = this.reflector.getAllAndOverride<RateLimitOptions>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!config) {
      return true;
    }

    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const response = httpContext.getResponse();

    const ip = request.ip || request.headers['x-forwarded-for'] || '127.0.0.1';
    let user = request.user;

    if (!user) {
      const authHeader = request.headers['authorization'];
      if (authHeader) {
        const parts = authHeader.split(' ');
        if (parts.length === 2 && parts[0] === 'Bearer') {
          const token = parts[1];
          try {
            const payload = await this.tokenService.verifyAccessToken(token);
            if (payload && payload.sub) {
              user = {
                id: payload.sub,
                username: payload.username,
                role: payload.role,
              };
              request.user = user;
            }
          } catch (err) {
            console.error('RateLimitGuard token verification failed:', err.message);
            throw new UnauthorizedException('Invalid or expired token');
          }
        }
      }
    }

    const userId = user?.id;

    let identifier = ip;
    if (config.tier === 'AUTH') {
      identifier = ip;
    } else {
      identifier = userId || ip;
    }

    const key = `ratelimit:${config.tier}:${identifier}`;
    const now = Date.now();
    const windowMs = 60000; // 1 minute

    let limit = 100;
    const isTest = process.env.NODE_ENV === 'test';
    const enforceTestLimit = request.headers['x-test-rate-limit'] === 'true';

    if (config.tier === 'AUTH') {
      limit = (isTest && !enforceTestLimit) ? 1000 : 5;
    } else if (config.tier === 'WRITE') {
      limit = (isTest && !enforceTestLimit) ? 1000 : 30;
    }

    const member = `${now}:${randomUUID()}`;

    const { allowed, remaining, resetDelayMs } =
      await this.rateLimiterService.isRateLimited(
        key,
        now,
        windowMs,
        limit,
        member,
      );

    if (allowed) {
      response.header('X-RateLimit-Limit', limit.toString());
      response.header('X-RateLimit-Remaining', remaining.toString());
      response.header('X-RateLimit-Reset', (now + windowMs).toString());
      return true;
    } else {
      const retryAfterSec = Math.ceil(resetDelayMs / 1000);
      response.header('X-RateLimit-Limit', limit.toString());
      response.header('X-RateLimit-Remaining', '0');
      response.header('X-RateLimit-Reset', (now + resetDelayMs).toString());
      response.header('Retry-After', retryAfterSec.toString());

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Too Many Requests',
          retryAfter: retryAfterSec,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
