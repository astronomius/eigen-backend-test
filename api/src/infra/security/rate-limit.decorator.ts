import { SetMetadata } from '@nestjs/common';

export type RateLimitTier = 'AUTH' | 'READ' | 'WRITE';

export interface RateLimitOptions {
  tier: RateLimitTier;
}

export const RATE_LIMIT_KEY = 'rate_limit_config';
export const RateLimit = (options: RateLimitOptions) => 
  SetMetadata(RATE_LIMIT_KEY, options);
