import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rateLimit';
export const SKIP_RATE_LIMIT_KEY = 'skipRateLimit';

export interface RateLimitOptions {
  ttl?: number;
  limit?: number;
  keyGenerator?: (request: any) => string;
  errorMessage?: string;
}

/**
 * Rate Limiting 설정 데코레이터
 * @param options Rate Limiting 옵션
 */
export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);

/**
 * Rate Limiting 건너뛰기 데코레이터
 */
export const SkipRateLimit = () => SetMetadata(SKIP_RATE_LIMIT_KEY, true);
