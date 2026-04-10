import { Injectable, Inject, OnModuleDestroy } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';
import { Redis } from 'ioredis';

import { CACHE_MODULE_OPTIONS } from './constants';
import { CacheModuleOptions } from './interfaces';
import { CompressionUtil } from './utils';

@Injectable()
export class CacheService implements OnModuleDestroy {
  private redis: Redis;
  private readonly compressionThreshold: number;
  private readonly enableCompression: boolean;
  private readonly defaultTtl: number;
  private readonly keyPrefix: string;
  private readonly namespace: string;

  constructor(
    private readonly logger: LoggerService,
    @Inject(CACHE_MODULE_OPTIONS) readonly options: CacheModuleOptions,
  ) {
    this.logger.setContext('CacheService');

    // Redis 비밀번호 경고 처리
    const originalWarn = console.warn;
    console.warn = (...args: any[]) => {
      const message = args.join(' ');
      if (message.includes("This Redis server's `default` user does not require a password")) {
        this.logger.warn(
          'Redis: 기본 사용자는 비밀번호가 필요하지 않지만 비밀번호가 제공되었습니다',
        );
        return;
      }
      originalWarn.apply(console, args);
    };

    this.redis = new Redis({
      ...options.redis,
      lazyConnect: true,
      showFriendlyErrorStack: true,
      connectTimeout: options.connectTimeout ?? 2000,
      commandTimeout: options.commandTimeout ?? 500,
    });

    // 원래 console.warn 복원
    setTimeout(() => {
      console.warn = originalWarn;
    }, 100);

    this.compressionThreshold = options.compressionThreshold || 10240;
    this.enableCompression = options.enableCompression ?? true;
    this.defaultTtl = options.ttl || 300;
    this.keyPrefix = options.keyPrefix || 'cache';
    this.namespace = options.namespace || 'default';

    this.setupRedisEventListeners();
    this.redis.connect().catch((err) => {
      this.logger.error('Redis 연결 실패', err);
    });
  }

  private setupRedisEventListeners(): void {
    this.redis.on('connect', () => {
      this.logger.info('Redis 연결 성공');
    });

    this.redis.on('ready', () => {
      this.logger.info('Redis 준비 완료');
    });

    this.redis.on('error', (err) => {
      if (err.message?.includes('default') && err.message?.includes('password')) {
        this.logger.warn(
          'Redis: 기본 사용자는 비밀번호가 필요하지 않지만 비밀번호가 제공되었습니다',
        );
      } else {
        this.logger.error('Redis 오류', err);
      }
    });

    this.redis.on('close', () => {
      this.logger.warn('Redis 연결 종료');
    });

    this.redis.on('reconnecting', (delay: number) => {
      this.logger.info(`Redis 재연결 시도 중 (${delay}ms 후)`);
    });

    this.redis.on('end', () => {
      this.logger.warn('Redis 연결 완전 종료');
    });

    this.redis.on('warning', (warning: string) => {
      this.logger.warn(`Redis 경고: ${warning}`);
    });
  }

  private buildKey(key: string): string {
    return `${this.keyPrefix}:${this.namespace}:${key}`;
  }

  async get<T = any>(key: string): Promise<T | null> {
    try {
      const fullKey = this.buildKey(key);
      const data = await this.redis.get(fullKey);

      if (!data) {
        return null;
      }

      const metadata = await this.redis.get(`${fullKey}:meta`);
      const isCompressed = metadata ? JSON.parse(metadata).compressed : false;

      return await CompressionUtil.decompress(data, isCompressed);
    } catch (error: any) {
      this.logger.error(`캐시 조회 실패: ${key}`, error);
      return null;
    }
  }

  async set(
    key: string,
    value: any,
    options?: { ttl?: number; compress?: boolean },
  ): Promise<void> {
    try {
      const fullKey = this.buildKey(key);
      const ttl = options?.ttl || this.defaultTtl;
      const shouldCompress = options?.compress ?? this.enableCompression;

      const { compressed, data } = shouldCompress
        ? await CompressionUtil.compress(value, this.compressionThreshold)
        : { compressed: false, data: JSON.stringify(value) };

      await this.redis.setex(fullKey, ttl, data);

      if (compressed) {
        await this.redis.setex(`${fullKey}:meta`, ttl, JSON.stringify({ compressed }));
      }
    } catch (error: any) {
      this.logger.error(`캐시 저장 실패: ${key}`, error);
      throw error;
    }
  }

  async del(key: string): Promise<void> {
    try {
      const fullKey = this.buildKey(key);
      await this.redis.del(fullKey);
      await this.redis.del(`${fullKey}:meta`);
    } catch (error: any) {
      this.logger.error(`캐시 삭제 실패: ${key}`, error);
      throw error;
    }
  }

  async deletePattern(pattern: string): Promise<void> {
    try {
      const fullPattern = this.buildKey(pattern);
      const keys = await this.redis.keys(fullPattern);

      if (keys.length > 0) {
        const pipeline = this.redis.pipeline();
        keys.forEach((key) => {
          pipeline.del(key);
          pipeline.del(`${key}:meta`);
        });
        await pipeline.exec();
      }
    } catch (error: any) {
      this.logger.error(`패턴 삭제 실패: ${pattern}`, error);
      throw error;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const fullKey = this.buildKey(key);
      const result = await this.redis.exists(fullKey);
      return result === 1;
    } catch (error: any) {
      this.logger.error(`캐시 존재 확인 실패: ${key}`, error);
      return false;
    }
  }

  async ttl(key: string): Promise<number> {
    try {
      const fullKey = this.buildKey(key);
      return await this.redis.ttl(fullKey);
    } catch (error: any) {
      this.logger.error(`TTL 조회 실패: ${key}`, error);
      return -1;
    }
  }

  async expire(key: string, ttl: number): Promise<boolean> {
    try {
      const fullKey = this.buildKey(key);
      const result = await this.redis.expire(fullKey, ttl);
      if (result === 1) {
        await this.redis.expire(`${fullKey}:meta`, ttl);
      }
      return result === 1;
    } catch (error: any) {
      this.logger.error(`만료 시간 설정 실패: ${key}`, error);
      return false;
    }
  }

  async reset(): Promise<void> {
    try {
      const pattern = this.buildKey('*');
      const keys = await this.redis.keys(pattern);

      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error: any) {
      this.logger.error('캐시 초기화 실패', error);
      throw error;
    }
  }

  async mget<T = any>(keys: string[]): Promise<(T | null)[]> {
    try {
      const fullKeys = keys.map((key) => this.buildKey(key));
      const values = await this.redis.mget(...fullKeys);

      const results = await Promise.all(
        values.map(async (value, index) => {
          if (!value) return null;

          const metaKey = `${fullKeys[index]}:meta`;
          const metadata = await this.redis.get(metaKey);
          const isCompressed = metadata ? JSON.parse(metadata).compressed : false;

          return await CompressionUtil.decompress(value, isCompressed);
        }),
      );

      return results;
    } catch (error: any) {
      this.logger.error('다중 캐시 조회 실패', error);
      return keys.map(() => null);
    }
  }

  async mset(items: Array<{ key: string; value: any; ttl?: number }>): Promise<void> {
    try {
      const pipeline = this.redis.pipeline();

      for (const item of items) {
        const fullKey = this.buildKey(item.key);
        const ttl = item.ttl || this.defaultTtl;

        const { compressed, data } = this.enableCompression
          ? await CompressionUtil.compress(item.value, this.compressionThreshold)
          : { compressed: false, data: JSON.stringify(item.value) };

        pipeline.setex(fullKey, ttl, data);

        if (compressed) {
          pipeline.setex(`${fullKey}:meta`, ttl, JSON.stringify({ compressed }));
        }
      }

      await pipeline.exec();
    } catch (error: any) {
      this.logger.error('다중 캐시 저장 실패', error);
      throw error;
    }
  }

  async keys(pattern: string = '*'): Promise<string[]> {
    try {
      const fullPattern = this.buildKey(pattern);
      const keys = await this.redis.keys(fullPattern);
      const prefix = this.buildKey('');

      return keys
        .filter((key) => !key.endsWith(':meta'))
        .map((key) => key.substring(prefix.length));
    } catch (error: any) {
      this.logger.error('키 목록 조회 실패', error);
      return [];
    }
  }

  async size(): Promise<number> {
    try {
      const pattern = this.buildKey('*');
      const keys = await this.redis.keys(pattern);
      return keys.filter((key) => !key.endsWith(':meta')).length;
    } catch (error: any) {
      this.logger.error('캐시 크기 조회 실패', error);
      return 0;
    }
  }

  async flush(): Promise<void> {
    await this.redis.flushdb();
  }

  async getClient(): Promise<Redis> {
    return this.redis;
  }

  async onModuleDestroy(): Promise<void> {
    this.logger.info('Redis 연결 종료 중...');
    await this.redis.quit();
  }
}
