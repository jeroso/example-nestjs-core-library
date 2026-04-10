import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import {
  RATE_LIMIT_KEY,
  SKIP_RATE_LIMIT_KEY,
  RateLimitOptions,
} from '../decorators/rate-limit.decorator';

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

/**
 * 전역 Rate Limiting Guard
 * APP_GUARD로 등록하여 사용
 */
@Injectable()
export class GlobalRateLimitGuard implements CanActivate {
  private store = new Map<string, RateLimitEntry>();

  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Skip 체크
    const skipRateLimit = this.reflector.getAllAndOverride<boolean>(SKIP_RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skipRateLimit) {
      return true;
    }

    // 데코레이터에서 옵션 가져오기
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // RateLimit 데코레이터가 없으면 통과
    if (!options) {
      return true;
    }

    const ttl = options.ttl || 60; // 기본값: 60초
    const limit = options.limit || 100; // 기본값: 100개
    const keyGenerator = options.keyGenerator;
    const errorMessage = options.errorMessage;
    const request = context.switchToHttp().getRequest();
    const key = this.generateKey(request, keyGenerator);
    const now = Date.now();

    const entry = this.store.get(key);

    if (!entry || now > entry.resetTime) {
      // 새 엔트리 생성 또는 리셋
      this.store.set(key, {
        count: 1,
        resetTime: now + ttl * 1000,
      });
      return true;
    }

    entry.count++;

    if (entry.count > limit) {
      // HttpException을 명시적으로 throw
      throw new HttpException(
        errorMessage || '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private generateKey(request: any, keyGenerator?: (request: any) => string): string {
    if (keyGenerator) {
      return keyGenerator(request);
    }

    // 기본: IP 주소 기반
    const ip =
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.headers['x-real-ip'] ||
      request.connection?.remoteAddress ||
      request.socket?.remoteAddress ||
      request.ip ||
      'unknown';

    return `rate-limit:${ip}`;
  }
}
