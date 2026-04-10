# @example-core/cache

NestJS를 위한 강력한 Redis 기반 캐싱 모듈입니다. 분산 캐싱, 자동 압축, 데코레이터 기반 캐싱을 지원합니다.

## 설치

```bash
pnpm add @example-core/cache ioredis
```

## 기능

- 🚀 Redis 기반 분산 캐싱
- 🎯 데코레이터 기반 선언적 캐싱 (@Cacheable, @CacheEvict, @CachePut)
- 🗜️ 자동 데이터 압축 (임계값 설정 가능)
- 🔑 지능형 캐시 키 생성
- 🔄 TTL 관리
- 🎨 패턴 기반 캐시 삭제
- 📦 다중 캐시 작업 (mget, mset)
- 🛡️ 네임스페이스 지원

## 사용법

### 기본 설정

```typescript
import { Module } from '@nestjs/common';
import { CacheModule } from '@example-core/cache';

@Module({
  imports: [
    CacheModule.forRoot({
      redis: {
        host: 'localhost',
        port: 6379,
        password: 'your-password',
        db: 0,
      },
      ttl: 300, // 기본 TTL 5분
      keyPrefix: 'myapp',
      namespace: 'v1',
      enableCompression: true,
      compressionThreshold: 10240, // 10KB 이상일 때 압축
    }),
  ],
})
export class AppModule {}
```

### 비동기 설정

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CacheModule } from '@example-core/cache';

@Module({
  imports: [
    CacheModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        redis: {
          host: configService.get('REDIS_HOST'),
          port: configService.get('REDIS_PORT'),
          password: configService.get('REDIS_PASSWORD'),
        },
        ttl: configService.get('CACHE_TTL', 300),
        namespace: configService.get('APP_VERSION', 'v1'),
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### 서비스에서 직접 사용

```typescript
import { Injectable } from '@nestjs/common';
import { CacheService } from '@example-core/cache';

@Injectable()
export class UserService {
  constructor(private readonly cacheService: CacheService) {}

  async getUser(userId: string) {
    // 캐시 조회
    const cachedUser = await this.cacheService.get(`user:${userId}`);
    if (cachedUser) {
      return cachedUser;
    }

    // DB에서 조회
    const user = await this.userRepository.findOne(userId);

    // 캐시에 저장 (10분 TTL)
    await this.cacheService.set(`user:${userId}`, user, { ttl: 600 });

    return user;
  }

  async updateUser(userId: string, data: UpdateUserDto) {
    const user = await this.userRepository.update(userId, data);

    // 캐시 무효화
    await this.cacheService.del(`user:${userId}`);

    return user;
  }
}
```

### @Cacheable 데코레이터 사용

```typescript
import { Injectable } from '@nestjs/common';
import { Cacheable, CacheEvict, CachePut } from '@example-core/cache';

@Injectable()
export class ProductService {
  constructor(private readonly productRepository: ProductRepository) {}

  @Cacheable({ ttl: 600 })
  async getProduct(productId: string) {
    return await this.productRepository.findOne(productId);
  }

  @Cacheable({
    key: (args) => `products:category:${args[0]}`,
    ttl: 300,
    condition: (args, result) => result.length > 0,
  })
  async getProductsByCategory(categoryId: string) {
    return await this.productRepository.findByCategory(categoryId);
  }

  @CacheEvict({ key: (args) => `product:${args[0]}` })
  async updateProduct(productId: string, data: UpdateProductDto) {
    return await this.productRepository.update(productId, data);
  }

  @CacheEvict({ pattern: 'products:*' })
  async clearProductCache() {
    // products:로 시작하는 모든 캐시 삭제
  }
}
```

### @CachePut 데코레이터 사용

```typescript
@Injectable()
export class InventoryService {
  constructor(private readonly inventoryRepository: InventoryRepository) {}

  @CachePut({
    key: (args) => `inventory:${args[0]}`,
    ttl: 60,
  })
  async updateInventory(productId: string, quantity: number) {
    // 메서드 실행 후 결과를 캐시에 저장/업데이트
    const inventory = await this.inventoryRepository.update(productId, quantity);
    return inventory;
  }
}
```

### 다중 캐시 작업

```typescript
@Injectable()
export class BatchService {
  constructor(private readonly cacheService: CacheService) {}

  async processBatch(ids: string[]) {
    // 다중 조회
    const cacheKeys = ids.map((id) => `item:${id}`);
    const cachedItems = await this.cacheService.mget(cacheKeys);

    // 캐시 미스 항목 찾기
    const missingIds = ids.filter((id, index) => !cachedItems[index]);

    if (missingIds.length > 0) {
      // DB에서 조회
      const items = await this.itemRepository.findByIds(missingIds);

      // 다중 저장
      const cacheEntries = items.map((item) => ({
        key: `item:${item.id}`,
        value: item,
        ttl: 300,
      }));
      await this.cacheService.mset(cacheEntries);
    }
  }
}
```

### 패턴 기반 작업

```typescript
@Injectable()
export class CacheManagementService {
  constructor(private readonly cacheService: CacheService) {}

  async clearUserCaches(userId: string) {
    // user:123:* 패턴의 모든 캐시 삭제
    await this.cacheService.deletePattern(`user:${userId}:*`);
  }

  async getCacheStats() {
    // 모든 캐시 키 조회
    const keys = await this.cacheService.keys('*');

    // 캐시 크기
    const size = await this.cacheService.size();

    return {
      keys,
      totalKeys: size,
    };
  }
}
```

### 압축 설정

```typescript
@Injectable()
export class LargeDataService {
  constructor(
    private readonly dataRepository: DataRepository,
    @InjectCacheManager() private readonly cacheService: CacheService,
  ) {}

  @Cacheable({
    compress: true, // 강제 압축
    ttl: 3600,
  })
  async getLargeDataset() {
    // 큰 데이터셋은 자동으로 압축되어 저장
    return await this.dataRepository.findLargeDataset();
  }

  async saveLargeData(data: any) {
    // 수동으로 압축 옵션 지정
    await this.cacheService.set('large-data', data, {
      compress: true,
      ttl: 3600,
    });
  }
}
```

## API 참조

### CacheService 메서드

- `get<T>(key: string): Promise<T | null>` - 캐시 조회
- `set(key: string, value: any, options?: { ttl?: number; compress?: boolean }): Promise<void>` - 캐시 저장
- `del(key: string): Promise<void>` - 캐시 삭제
- `deletePattern(pattern: string): Promise<void>` - 패턴으로 삭제
- `exists(key: string): Promise<boolean>` - 존재 여부 확인
- `ttl(key: string): Promise<number>` - TTL 조회
- `expire(key: string, ttl: number): Promise<boolean>` - TTL 설정
- `reset(): Promise<void>` - 네임스페이스 내 모든 캐시 삭제
- `mget<T>(keys: string[]): Promise<(T | null)[]>` - 다중 조회
- `mset(items: Array<{ key: string; value: any; ttl?: number }>): Promise<void>` - 다중 저장
- `keys(pattern?: string): Promise<string[]>` - 키 목록 조회
- `size(): Promise<number>` - 캐시 크기
- `flush(): Promise<void>` - 전체 DB 초기화

### 데코레이터

#### @Cacheable

```typescript
@Cacheable({
  ttl?: number;
  key?: string | ((args: any[]) => string);
  condition?: (args: any[], result: any) => boolean;
  compress?: boolean;
  version?: string;
})
```

#### @CacheEvict

```typescript
@CacheEvict({
  key?: string | ((args: any[]) => string);
  allEntries?: boolean;
  pattern?: string;
})
```

#### @CachePut

```typescript
@CachePut({
  ttl?: number;
  key?: string | ((args: any[]) => string);
  condition?: (args: any[], result: any) => boolean;
  compress?: boolean;
})
```

## 고급 설정

### Redis 클러스터 설정

```typescript
CacheModule.forRoot({
  redis: {
    clusters: [
      { host: 'redis-1', port: 6379 },
      { host: 'redis-2', port: 6379 },
      { host: 'redis-3', port: 6379 },
    ],
    redisOptions: {
      password: 'cluster-password',
    },
  },
});
```

### Sentinel 설정

```typescript
CacheModule.forRoot({
  redis: {
    sentinels: [
      { host: 'sentinel-1', port: 26379 },
      { host: 'sentinel-2', port: 26379 },
    ],
    name: 'mymaster',
    password: 'redis-password',
  },
});
```

## 모니터링

```typescript
@Injectable()
export class CacheMonitorService {
  constructor(private readonly cacheService: CacheService) {}

  async getMetrics() {
    const client = await this.cacheService.getClient();
    const info = await client.info();

    return {
      connected: client.status === 'ready',
      memoryUsage: info.match(/used_memory_human:(.+)/)?.[1],
      totalKeys: await this.cacheService.size(),
      hitRate: info.match(/keyspace_hits:(.+)/)?.[1],
    };
  }
}
```
