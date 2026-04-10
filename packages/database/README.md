# @example-core/database

Example NestJS Database Package - 공통 Prisma 스키마와 데이터베이스 서비스를 제공합니다.

## 특징

- **공통 Prisma 스키마**: 패키지에서 중앙 관리되는 schema.prisma
- **자동 클라이언트 생성**: 패키지 설치 시 Prisma 클라이언트 자동 생성
- **Connection Pool 설정**: 환경변수 및 모듈 옵션으로 커스터마이징 가능
- **Writer/Reader 분리**: Aurora MySQL 클러스터 지원
- **트랜잭션 및 헬스체크**: 내장된 유틸리티 서비스

## 설치

```bash
pnpm add @example-core/database
```

> **참고**: `@prisma/client`와 `prisma`는 패키지에 포함되어 있어 별도 설치 불필요

## 사용법

### 기본 설정 (환경변수 자동 감지)

`DATABASE_URL` 환경변수 또는 EKS secret 환경변수가 설정되어 있으면 자동으로 감지합니다.

```typescript
import { Module } from '@nestjs/common';
import { DatabaseModule } from '@example-core/database';

@Module({
  imports: [
    // 환경변수 자동 감지 - 가장 간단한 설정
    DatabaseModule.forRoot(),

    // 또는 Reader 활성화
    DatabaseModule.forRoot({
      enableReader: true,
    }),
  ],
})
export class AppModule {}
```

#### 지원하는 환경변수

**로컬 개발 환경:**
```bash
DATABASE_URL=mysql://user:password@localhost:3306/example_db
DATABASE_READER_URL=mysql://user:password@localhost:3306/example_db  # 선택
```

**EKS 배포 환경 (자동 감지):**
```bash
# Writer
DB_WRITER_HOST=writer.cluster.ap-northeast-2.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=password

# Reader
EXAMPLE_RDS_READER_DB_HOST=reader.cluster.ap-northeast-2.rds.amazonaws.com
EXAMPLE_RDS_READONLY_DB_USER=readonly
EXAMPLE_RDS_READONLY_DB_PASSWORD=password
```

> `DATABASE_URL`이 있으면 우선 사용하고, 없으면 `EXAMPLE_RDS_*` 환경변수로 URL을 자동 생성합니다.

> ⚠️ **중요**: `enableReader: true` 사용 시 Reader 환경변수가 설정되지 않으면 Writer DB로 fallback됩니다. 읽기/쓰기 분리가 필요한 경우 Reader 환경변수를 반드시 설정하세요.

### 명시적 URL 설정

환경변수 대신 직접 URL을 지정할 수도 있습니다.

```typescript
DatabaseModule.forRoot({
  writerUrl: 'mysql://user:password@localhost:3306/example_db',
  readerUrl: 'mysql://user:password@localhost:3307/example_db',
  enableReader: true,
})
```

### 비동기 설정

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseModule } from '@example-core/database';

@Module({
  imports: [
    ConfigModule.forRoot(),
    DatabaseModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        enableReader: configService.get('NODE_ENV') === 'production',
        // writerUrl, readerUrl 생략 시 환경변수에서 자동 감지
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### 방법 2: 커스텀 설정 (고급 사용자용)

각 애플리케이션에서 자체 스키마를 사용하거나 세밀한 제어가 필요한 경우 사용합니다.

#### 1. Database Provider 작성

```typescript
// src/database/database.provider.ts
import { Provider } from '@nestjs/common';
import { PrismaClient } from '@prisma/client'; // 또는 자체 생성된 클라이언트
import { DatabaseService, DatabaseReaderService } from '@example-core/database';
import { LoggerService } from '@example-core/logger';

export const databaseProviders: Provider[] = [
  {
    provide: 'PRISMA_CLIENT_WRITER',
    useFactory: async () => {
      const client = new PrismaClient({
        datasources: {
          db: { url: process.env.DATABASE_URL },
        },
        log: [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'error' },
        ],
      });
      await client.$connect();
      return client;
    },
  },
  {
    provide: DatabaseService,
    useFactory: (logger: LoggerService, prismaClient: PrismaClient) =>
      new DatabaseService(logger, prismaClient),
    inject: [LoggerService, 'PRISMA_CLIENT_WRITER'],
  },
  // Reader 설정 (필요한 경우)...
];
```

#### 2. Database Module 작성

```typescript
// src/database/database.module.ts
import { Module, Global } from '@nestjs/common';
import { databaseProviders } from './database.provider';

@Global()
@Module({
  providers: [...databaseProviders],
  exports: [...databaseProviders],
})
export class AppDatabaseModule {}
```

#### 3. App Module에 등록

```typescript
import { Module } from '@nestjs/common';
import { AppDatabaseModule } from './database/database.module';

@Module({
  imports: [AppDatabaseModule],
})
export class AppModule {}
```

### 서비스에서 사용

#### DatabaseService 사용 (권장)

```typescript
import { Injectable } from '@nestjs/common';
import { DatabaseService, PrismaClient } from '@example-core/database';

@Injectable()
export class UserService {
  private readonly prisma: PrismaClient;

  constructor(private readonly database: DatabaseService) {
    this.prisma = this.database.getClient() as PrismaClient;
  }

  async findUser(id: string) {
    return this.prisma.j2tMember.findUnique({
      where: { memId: id }
    });
  }
}
```

#### PrismaClient 직접 사용

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@example-core/database'; // 패키지에서 제공

@Injectable()
export class UserService {
  private prisma = new PrismaClient({
    datasources: {
      db: { url: process.env.DATABASE_URL }
    }
  });

  async findUser(id: string) {
    return this.prisma.j2tMember.findUnique({
      where: { memId: id }
    });
  }
}
```

#### Reader 서비스 사용

```typescript
import { Injectable } from '@nestjs/common';
import { DatabaseService, DatabaseReaderService, PrismaClient } from '@example-core/database';

@Injectable()
export class UserService {
  private readonly writer: PrismaClient;
  private readonly reader: PrismaClient;

  constructor(
    private readonly database: DatabaseService,
    private readonly databaseReader: DatabaseReaderService,
  ) {
    this.writer = this.database.getClient() as PrismaClient;
    this.reader = this.databaseReader.getClient() as PrismaClient;
  }

  // 쓰기 작업 - Writer 사용
  async createUser(data: CreateUserDto) {
    return this.writer.j2tMember.create({ data });
  }

  // 읽기 작업 - Reader 사용
  async findUsers() {
    return this.reader.j2tMember.findMany();
  }
}
```

### 5. 트랜잭션 사용

```typescript
import { Injectable } from '@nestjs/common';
import { DatabaseService, PrismaClient } from '@example-core/database';

@Injectable()
export class UserService {
  private readonly prisma: PrismaClient;

  constructor(private readonly database: DatabaseService) {
    this.prisma = this.database.getClient() as PrismaClient;
  }

  // 기본 트랜잭션
  async transferPoints(fromId: string, toId: string, points: number) {
    return this.prisma.$transaction(async (tx) => {
      await tx.j2tMember.update({
        where: { memId: fromId },
        data: { points: { decrement: points } }
      });

      await tx.j2tMember.update({
        where: { memId: toId },
        data: { points: { increment: points } }
      });
    });
  }

  // 격리 수준 지정
  async criticalUpdate(data: UpdateDto) {
    return this.prisma.$transaction(
      async (tx) => {
        // 중요한 업데이트 로직
        return tx.j2tMember.update({
          where: { memId: data.id },
          data: data.updates
        });
      },
      {
        isolationLevel: 'Serializable',
        timeout: 10000,
      }
    );
  }
}
```

## Connection Pool 설정

### 환경변수로 설정

```bash
# Writer 설정
DB_WRITER_CONNECTION_LIMIT=10
DB_WRITER_POOL_TIMEOUT=10000
DB_WRITER_QUERY_TIMEOUT=60000
DB_WRITER_IDLE_TIMEOUT=300000
DB_WRITER_ACQUIRE_TIMEOUT=60000

# Reader 설정
DB_READER_CONNECTION_LIMIT=30
DB_READER_POOL_TIMEOUT=5000
DB_READER_QUERY_TIMEOUT=30000
DB_READER_IDLE_TIMEOUT=300000
DB_READER_ACQUIRE_TIMEOUT=30000
```

### 모듈 옵션으로 설정

```typescript
DatabaseModule.forRoot({
  connectionOptions: {
    writer: {
      connectionLimit: 15,
      poolTimeout: 8000,
      queryTimeout: 45000,
    },
    reader: {
      connectionLimit: 50,
      queryTimeout: 20000,
    }
  }
})
```

## 기본 Connection Pool 값

| 설정 | Writer 기본값 | Reader 기본값 |
|------|---------------|---------------|
| connectionLimit | 10 | 30 |
| poolTimeout | 10초 | 5초 |
| queryTimeout | 60초 | 30초 |
| idleTimeout | 5분 | 5분 |
| acquireTimeout | 60초 | 30초 |

## 제공되는 서비스

### DatabaseService
- 메인 Writer 데이터베이스 서비스
- 모든 CRUD 작업 지원

### DatabaseReaderService (선택적)
- 읽기 전용 서비스
- SELECT 쿼리만 허용

### DatabaseTransactionService
- 트랜잭션 관리 헬퍼

### DatabaseHealthService
- Writer/Reader 연결 상태 확인
- 데이터베이스 헬스체크 및 모니터링

## 헬스체크 사용법

### 기본 헬스체크

```typescript
import { Injectable } from '@nestjs/common';
import { DatabaseHealthService } from '@example-core/database';

@Injectable()
export class HealthController {
  constructor(private readonly healthService: DatabaseHealthService) {}

  @Get('/health/database')
  async checkDatabaseHealth() {
    const result = await this.healthService.checkHealth();
    return {
      status: result.status,
      writer: result.writer,
      reader: result.reader,
    };
  }

  @Get('/health/database/writer')
  async checkWriter() {
    const isHealthy = await this.healthService.checkWriter();
    return { status: isHealthy ? 'healthy' : 'unhealthy' };
  }

  @Get('/health/database/reader')
  async checkReader() {
    const isHealthy = await this.healthService.checkReader();
    return { status: isHealthy ? 'healthy' : 'unhealthy' };
  }
}
```

### 연결 재시도

```typescript
@Injectable()
export class DatabaseMaintenanceService {
  constructor(private readonly healthService: DatabaseHealthService) {}

  async reconnectDatabase() {
    try {
      // 모든 연결 재시도
      await this.healthService.reconnect('all');
      
      // 또는 특정 연결만 재시도
      await this.healthService.reconnect('writer');
      await this.healthService.reconnect('reader');
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}
```

### 헬스체크 응답 예시

```json
{
  "status": "healthy",
  "writer": {
    "connected": true,
    "latency": 15
  },
  "reader": {
    "connected": true,
    "latency": 8
  }
}
```

## 환경 변수

### 로컬 개발 환경

```bash
# 필수 (둘 중 하나 선택)
DATABASE_URL=mysql://user:password@localhost:3306/example_db

# Reader 사용 시 (선택)
DATABASE_READER_URL=mysql://user:password@localhost:3307/example_db

# 개발 환경
NODE_ENV=development
```

### EKS 배포 환경 (GitHub Secret → EKS Secret)

```bash
# Writer 연결 정보
DB_WRITER_HOST=writer.cluster.ap-northeast-2.rds.amazonaws.com
DB_USER=admin
DB_PASSWORD=password

# Reader 연결 정보
EXAMPLE_RDS_READER_DB_HOST=reader.cluster.ap-northeast-2.rds.amazonaws.com
EXAMPLE_RDS_READONLY_DB_USER=readonly
EXAMPLE_RDS_READONLY_DB_PASSWORD=password
```

> EKS 환경에서는 위 환경변수들이 자동으로 `mysql://user:password@host:3306/example_db` 형식의 URL로 변환됩니다.

## 테스트

### 테스트 환경 설정

패키지를 사용하는 프로젝트에서 통합 테스트를 작성할 수 있습니다.

#### 1. 테스트 의존성 설치

```bash
pnpm add -D testcontainers jest ts-jest @types/jest
```

#### 2. Jest 설정 (`jest.config.js`)

```javascript
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/../test/setup.ts'],
  testTimeout: 60000,
};
```

#### 3. 테스트 셋업 (`test/setup.ts`)

```typescript
import { GenericContainer, StartedTestContainer, Wait } from 'testcontainers';
import { PrismaClient } from '@example-core/database';
import { execSync } from 'child_process';

let mysqlContainer: StartedTestContainer;
let prisma: PrismaClient;

beforeAll(async () => {
  // MySQL 테스트 컨테이너 시작
  mysqlContainer = await new GenericContainer('mysql:8.0')
    .withEnvironment({
      MYSQL_ROOT_PASSWORD: 'testpassword',
      MYSQL_DATABASE: 'testdb',
      MYSQL_USER: 'testuser',
      MYSQL_PASSWORD: 'testpassword',
    })
    .withExposedPorts(3306)
    .withWaitStrategy(Wait.forLogMessage('ready for connections'))
    .start();

  const port = mysqlContainer.getMappedPort(3306);
  const databaseUrl = `mysql://root:testpassword@localhost:${port}/testdb`;

  process.env.DATABASE_URL = databaseUrl;

  // 스키마 푸시 (테스트용)
  execSync('npx prisma db push --force-reset', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });

  // Prisma 클라이언트 초기화
  prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  });

  await prisma.$connect();
  (global as any).prisma = prisma;
}, 60000);

afterAll(async () => {
  await prisma?.$disconnect();
  await mysqlContainer?.stop();
});

afterEach(async () => {
  if (!prisma) return;

  try {
    // 자동으로 모든 모델의 데이터 정리
    const modelNames = Object.keys(prisma).filter(key => {
      const model = (prisma as any)[key];
      return typeof model === 'object' && model.deleteMany;
    });

    const deleteOperations = modelNames.map(modelName => {
      const model = (prisma as any)[modelName];
      return model.deleteMany();
    });

    await prisma.$transaction(deleteOperations);
  } catch (error) {
    console.warn('Failed to clean up test data:', error);
  }
});
```

#### 4. 테스트 예제 (`src/database.spec.ts`)

```typescript
import { PrismaClient } from '@example-core/database';

declare global {
  var prisma: PrismaClient;
}

describe('Database Integration', () => {
  it('should connect to database', async () => {
    expect(global.prisma).toBeDefined();
    await expect(global.prisma.$queryRaw`SELECT 1`).resolves.toBeDefined();
  });

  it('should create and read member', async () => {
    const member = await global.prisma.j2tMember.create({
      data: {
        memId: 'test001',
        memNickname: 'testuser',
        memEmail: 'test@example.com',
        memRegDate: new Date(),
        memUdtDate: new Date(),
      },
    });

    expect(member.idx).toBeDefined();
    expect(member.memId).toBe('test001');

    const foundMember = await global.prisma.j2tMember.findUnique({
      where: { memId: 'test001' },
    });

    expect(foundMember).toEqual(member);
  });

  it('should handle transactions', async () => {
    await global.prisma.$transaction(async (tx) => {
      const member1 = await tx.j2tMember.create({
        data: {
          memId: 'tx001',
          memNickname: 'Transaction User 1',
          memRegDate: new Date(),
          memUdtDate: new Date(),
        },
      });

      const member2 = await tx.j2tMember.create({
        data: {
          memId: 'tx002',
          memNickname: 'Transaction User 2',
          memRegDate: new Date(),
          memUdtDate: new Date(),
        },
      });

      expect(member1.memId).toBe('tx001');
      expect(member2.memId).toBe('tx002');
    });

    // 트랜잭션 완료 후 데이터 확인
    const members = await global.prisma.j2tMember.findMany({
      where: { memId: { in: ['tx001', 'tx002'] } },
    });

    expect(members).toHaveLength(2);
  });
});
```

#### 5. 테스트 실행

```bash
# 테스트 실행
pnpm test

# 특정 테스트 파일만 실행
pnpm test database.spec.ts

# 커버리지와 함께 실행
pnpm test:cov
```

### 테스트 특징

- **실제 MySQL 환경**: Docker 컨테이너로 실제 MySQL 8.0에서 테스트
- **자동 스키마 적용**: 패키지의 최신 스키마가 자동으로 테스트 DB에 적용
- **자동 데이터 정리**: 각 테스트 후 모든 테이블 데이터 자동 삭제
- **테스트 격리**: 각 테스트는 독립적으로 실행되어 서로 영향 없음
- **타입 안전성**: 패키지에서 제공하는 Prisma 타입 완전 지원

## 자동 빌드

패키지 설치 시 `prepublishOnly` 스크립트가 실행되어:

1. `prisma generate` - Prisma 클라이언트 생성
2. TypeScript 빌드 실행
3. 생성된 파일들을 `dist/` 폴더로 출력

## 주의사항

1. **공통 스키마**: Prisma 스키마는 패키지에서 중앙 관리
2. **자동 설치**: Prisma 관련 패키지들이 자동으로 포함됨
3. **Connection Pool**: 환경변수 → 모듈 옵션 순으로 우선순위 적용
4. **타입 안전성**: 패키지에서 제공하는 Prisma 타입 사용 권장

## 베스트 프랙티스

1. **환경별 설정**: 개발/운영 환경에 맞는 Connection Pool 설정
2. **읽기/쓰기 분리**: 가능한 Reader 서비스 활용
3. **트랜잭션**: 데이터 일관성이 중요한 작업에 트랜잭션 사용
4. **에러 처리**: Prisma 에러 코드 기반 적절한 에러 처리
5. **테스트**: 실제 데이터베이스 환경에서 통합 테스트 작성
