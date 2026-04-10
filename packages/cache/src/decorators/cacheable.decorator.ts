import { SetMetadata } from '@nestjs/common';

import { CACHEABLE_METADATA, CACHE_EVICT_METADATA, CACHE_PUT_METADATA } from '../constants';
import { CacheEvictOptions, CachePutOptions, CacheableOptions } from '../interfaces';

export function Cacheable(options: CacheableOptions = {}): MethodDecorator {
  return (target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    SetMetadata(CACHEABLE_METADATA, { ...options, methodName: propertyKey })(
      target,
      propertyKey,
      descriptor,
    );

    const originalMethod = descriptor.value;

    descriptor.value = async function (this: any, ...args: any[]) {
      const { getGlobalCacheService } = await import('../internal/global-cache');
      const cacheService = getGlobalCacheService();

      if (!cacheService) {
        return originalMethod.apply(this, args);
      }

      const className = target.constructor.name;
      const methodName = String(propertyKey);

      let cacheKey: string;
      if (typeof options.key === 'function') {
        cacheKey = options.key(args);
      } else if (options.key) {
        cacheKey = options.key;
      } else {
        const { CacheKeyGenerator } = await import('../utils/key-generator');
        cacheKey = CacheKeyGenerator.generate(className, methodName, args, {
          version: options.version,
        });
      }

      // 캐시에서 값 조회
      const cachedValue = await cacheService.get(cacheKey);
      if (cachedValue !== null && cachedValue !== undefined) {
        // LoggerService가 있는 경우 로그 출력
        const logger = (cacheService as any).logger;
        if (logger) {
          logger.debug(`캐시 히트: ${cacheKey}`, { className, methodName });
        }
        return cachedValue;
      }

      // 캐시 미스 로그
      const logger = (cacheService as any).logger;
      if (logger) {
        logger.debug(`캐시 미스: ${cacheKey}`, { className, methodName });
      }

      // 원본 메서드 실행
      const result = await originalMethod.apply(this, args);

      // 조건 확인
      if (options.condition && !options.condition(args, result)) {
        return result;
      }

      // 캐시에 저장 (실패해도 원본 결과 반환)
      try {
        await cacheService.set(cacheKey, result, {
          ttl: options.ttl,
          compress: options.compress,
        });
      } catch {
        // 캐시 저장 실패는 무시 (CacheService에서 이미 로깅됨)
      }

      return result;
    };

    return descriptor;
  };
}

export function CacheEvict(options: CacheEvictOptions = {}): MethodDecorator {
  return (target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    SetMetadata(CACHE_EVICT_METADATA, { ...options, methodName: propertyKey })(
      target,
      propertyKey,
      descriptor,
    );

    const originalMethod = descriptor.value;

    descriptor.value = async function (this: any, ...args: any[]) {
      const { getGlobalCacheService } = await import('../internal/global-cache');
      const cacheService = getGlobalCacheService();

      const result = await originalMethod.apply(this, args);

      if (!cacheService) {
        return result;
      }

      const className = target.constructor.name;
      const methodName = String(propertyKey);

      // 캐시 삭제 (실패해도 원본 결과 반환)
      try {
        if (options.allEntries) {
          await cacheService.reset();
        } else if (options.pattern) {
          await cacheService.deletePattern(options.pattern);
        } else {
          let cacheKey: string;
          if (typeof options.key === 'function') {
            cacheKey = options.key(args);
          } else if (options.key) {
            cacheKey = options.key;
          } else {
            const { CacheKeyGenerator } = await import('../utils/key-generator');
            cacheKey = CacheKeyGenerator.generate(className, methodName, args);
          }
          await cacheService.del(cacheKey);
        }
      } catch {
        // 캐시 삭제 실패는 무시 (CacheService에서 이미 로깅됨)
      }

      return result;
    };

    return descriptor;
  };
}

export function CachePut(options: CachePutOptions = {}): MethodDecorator {
  return (target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    SetMetadata(CACHE_PUT_METADATA, { ...options, methodName: propertyKey })(
      target,
      propertyKey,
      descriptor,
    );

    const originalMethod = descriptor.value;

    descriptor.value = async function (this: any, ...args: any[]) {
      const { getGlobalCacheService } = await import('../internal/global-cache');
      const cacheService = getGlobalCacheService();

      const result = await originalMethod.apply(this, args);

      if (!cacheService) {
        return result;
      }

      // 조건 확인
      if (options.condition && !options.condition(args, result)) {
        return result;
      }

      const className = target.constructor.name;
      const methodName = String(propertyKey);

      // 캐시에 저장 (실패해도 원본 결과 반환)
      try {
        let cacheKey: string;
        if (typeof options.key === 'function') {
          cacheKey = options.key(args);
        } else if (options.key) {
          cacheKey = options.key;
        } else {
          const { CacheKeyGenerator } = await import('../utils/key-generator');
          cacheKey = CacheKeyGenerator.generate(className, methodName, args);
        }

        await cacheService.set(cacheKey, result, {
          ttl: options.ttl,
          compress: options.compress,
        });
      } catch {
        // 캐시 저장 실패는 무시 (CacheService에서 이미 로깅됨)
      }

      return result;
    };

    return descriptor;
  };
}
