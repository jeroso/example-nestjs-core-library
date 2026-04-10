import { RedisOptions } from 'ioredis';

export interface CacheModuleOptions {
  redis?: RedisOptions;
  ttl?: number; // 기본 TTL (초)
  max?: number; // 최대 캐시 항목 수
  keyPrefix?: string; // 캐시 키 접두사
  namespace?: string; // 캐시 네임스페이스
  isGlobal?: boolean;
  enableCompression?: boolean; // 압축 활성화
  compressionThreshold?: number; // 압축 임계값 (bytes)
  connectTimeout?: number; // Redis 연결 타임아웃 (ms), 기본값 2000
  commandTimeout?: number; // Redis 명령 타임아웃 (ms), 기본값 500
}

export interface CacheKeyOptions {
  prefix?: string;
  suffix?: string;
  params?: Record<string, any>;
  version?: string;
}

export interface CacheableOptions {
  ttl?: number;
  key?: string | ((args: any[]) => string);
  condition?: (args: any[], result: any) => boolean;
  compress?: boolean;
  version?: string;
}

export interface CacheEvictOptions {
  key?: string | ((args: any[]) => string);
  allEntries?: boolean;
  pattern?: string;
}

export interface CachePutOptions {
  ttl?: number;
  key?: string | ((args: any[]) => string);
  condition?: (args: any[], result: any) => boolean;
  compress?: boolean;
}

export interface CacheManagerOptions {
  store?: any;
  ttl?: number;
  max?: number;
  isCacheableValue?: (value: any) => boolean;
}
