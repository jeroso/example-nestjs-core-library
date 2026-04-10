# @example-core/logger

NestJS를 위한 고성능 로깅 모듈입니다. Pino 기반으로 구조화된 JSON 로깅, 비동기 I/O, 자동 상관 관계 ID 추가 등을 제공합니다.

## 설치

```bash
pnpm add @example-core/logger
```

## 기능

- 🚀 **Pino 기반 초고속 로깅** (NestJS Logger 대비 15배 빠름)
- ⚡ **비동기 I/O** - 프로덕션 환경에서 논블로킹 로깅
- 🔍 상관 관계 ID (Correlation ID) **완전 자동 추가**
- 📊 JSON 형식 로깅 지원 (Loki/ELK 최적화)
- 🛡️ 민감한 데이터 자동 마스킹
- 🎯 요청/응답 인터셉터
- 📝 메서드 레벨 로깅 데코레이터
- 🔄 AsyncLocalStorage 기반 컨텍스트 자동 전파
- 🎨 개발 환경 Pretty Print 지원

## 사용법

### 기본 설정

```typescript
import { Module } from '@nestjs/common';
import { LoggerModule } from '@example-core/logger';

@Module({
  imports: [
    LoggerModule.forRoot({
      level: 'info', // trace, debug, info, warn, error, fatal
      sanitizeKeys: ['password', 'token', 'secret'],
      // Pino 옵션들이 자동 설정됨:
      // - 프로덕션: 비동기 I/O, JSON 출력
      // - 개발: Pretty Print, 컬러 출력
    }),
  ],
})
export class AppModule {}
```

### 비동기 설정

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from '@example-core/logger';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        level: configService.get('LOG_LEVEL', 'info'),
        sanitizeKeys: configService.get('SANITIZE_KEYS', ['password', 'token']),
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### 로깅 인터셉터 사용 (필수!)

```typescript
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggingInterceptor } from '@example-core/logger';

@Module({
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor, // 이것만 추가하면 자동화 완료!
    },
  ],
})
export class AppModule {}
```

### 서비스에서 사용 - Correlation ID 자동 포함

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';

@Injectable()
export class UserService {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('UserService');
  }

  async createUser(userData: CreateUserDto) {
    // ✅ correlationId가 자동으로 포함됨!
    this.logger.log('사용자 생성 시작', {
      userId: userData.email,
    });

    try {
      const user = await this.userRepository.save(userData);

      // ✅ 여기도 자동으로 correlationId 포함!
      this.logger.log('사용자 생성 완료', {
        userId: user.id,
      });

      return user;
    } catch (error) {
      // ✅ 에러 로그에도 자동 포함!
      this.logger.error('사용자 생성 실패', error);
      throw error;
    }
  }
}
```

### 메서드 데코레이터 사용

```typescript
import { Injectable } from '@nestjs/common';
import { Log, InjectLogger, LoggerService } from '@example-core/logger';

@Injectable()
export class PaymentService {
  constructor(@InjectLogger() private readonly logger: LoggerService) {}

  @Log('log')
  async processPayment(paymentData: PaymentDto) {
    // 메서드 시작/종료 자동 로깅 (correlationId 자동 포함)
    return await this.paymentGateway.process(paymentData);
  }

  @Log('debug')
  async validatePayment(paymentId: string) {
    // 디버그 레벨로 자동 로깅 (correlationId 자동 포함)
    return await this.paymentRepository.findOne(paymentId);
  }
}
```

## Correlation ID 자동화

### 동작 원리

1. **클라이언트 요청**
   - `x-correlation-id` 헤더 제공 시 사용
   - 없으면 자동 생성 (UUID v4)

2. **AsyncLocalStorage 기반 자동 전파**
   - LoggingInterceptor가 요청 전체를 CorrelationService.run()으로 감싸기
   - 모든 비동기 작업에서 자동으로 컨텍스트 유지

3. **모든 로그에 자동 포함**
   - LoggerService가 자동으로 correlationId 추가
   - 수동으로 추가할 필요 없음!

### 실제 로그 예시

```typescript
// 코드
this.logger.log('주문 처리', { orderId: 'order-123' });

// 출력 (Pino JSON 형식 + correlationId 자동 포함!)
{
  "level": 30, // info 레벨
  "time": "2024-01-15T10:30:00.000Z",
  "pid": 12345,
  "hostname": "api-server-1",
  "msg": "주문 처리",
  "context": "OrderService",
  "correlationId": "550e8400-e29b-41d4-a716-446655440000",  // 자동!
  "requestId": "123e4567-e89b-12d3-a456-426614174000",      // 자동!
  "orderId": "order-123",
  "environment": "production",
  "service": "my-service"
}
```

### 전체 요청 흐름 추적

하나의 API 요청에서 발생하는 모든 로그:

```json
// 1. 요청 시작 (LoggingInterceptor)
{
  "message": "요청 시작",
  "correlationId": "abc-123",
  "method": "POST",
  "url": "/api/orders"
}

// 2. 비즈니스 로직 (OrderService)
{
  "message": "재고 확인",
  "correlationId": "abc-123",  // 같은 ID!
  "productId": "prod-001"
}

// 3. 외부 서비스 호출 (PaymentService)
{
  "message": "결제 처리",
  "correlationId": "abc-123",  // 같은 ID!
  "amount": 50000
}

// 4. 요청 완료 (LoggingInterceptor)
{
  "message": "요청 완료",
  "correlationId": "abc-123",  // 같은 ID!
  "duration": 150
}
```

### 민감한 데이터 마스킹

#### 동작 방식

- **포함 여부로 판단**: 필드명에 sanitizeKey가 **포함**되어 있으면 마스킹
- **대소문자 구분 없음**: password, PASSWORD, Password 모두 동일하게 처리
- **부분 문자열 매칭**: `password`를 설정하면 `userPassword`, `passwordHash` 등도 마스킹
- **중첩 객체 지원**: 객체 내부의 모든 레벨에서 재귀적으로 처리

#### 기본 마스킹 키

```typescript
const defaultSanitizeKeys = [
  'password', // password, userPassword, passwordHash 등
  'token', // token, accessToken, refreshToken, authToken 등
  'secret', // secret, secretKey, apiSecret 등
  'apiKey', // apiKey, apiKeyHash 등
  'authorization', // authorization 헤더
  'cookie', // cookie, cookies 등
  'jwt', // jwt, jwtToken 등
  'accessToken', // accessToken
  'refreshToken', // refreshToken
];
```

#### 마스킹 예시

```typescript
// 입력
this.logger.log('사용자 인증', {
  email: 'user@example.com',        // ✅ 그대로 출력
  password: 'secret123',             // ❌ 마스킹 (password 포함)
  userPassword: 'abc123',            // ❌ 마스킹 (password 포함)
  accessToken: 'jwt.token.here',    // ❌ 마스킹 (token 포함)
  userId: 12345,                     // ✅ 그대로 출력
  apiKey: 'key-123-456',            // ❌ 마스킹 (apiKey 포함)
  headers: {
    authorization: 'Bearer token',   // ❌ 마스킹 (authorization 포함)
    'content-type': 'application/json' // ✅ 그대로 출력
  }
});

// 출력
{
  "message": "사용자 인증",
  "email": "user@example.com",
  "password": "[REDACTED]",
  "userPassword": "[REDACTED]",
  "accessToken": "[REDACTED]",
  "userId": 12345,
  "apiKey": "[REDACTED]",
  "headers": {
    "authorization": "[REDACTED]",
    "content-type": "application/json"
  }
}
```

#### 커스텀 마스킹 키 추가

```typescript
LoggerModule.forRoot({
  sanitizeKeys: [
    ...DEFAULT_SANITIZE_KEYS,
    'socialSecurityNumber', // 주민등록번호 관련 필드
    'creditCard', // creditCard, creditCardNumber 등
    'cvv', // cvv, cvvCode 등
    '비밀번호', // 한글 필드명도 지원
  ],
});
```

## API 참조

### LoggerService

- `debug(message: string, context?: LogContext | string): void`
- `log(message: string, context?: LogContext | string): void`
- `warn(message: string, context?: LogContext | string): void`
- `error(message: string, context?: LogContext | string | Error): void`
- `setContext(context: string): void`
- `getSanitizeKeys(): string[]`

### CorrelationService

- `run<T>(context: CorrelationContext, callback: () => T): T`
- `getContext(): CorrelationContext | undefined`
- `getCorrelationId(): string | undefined`
- `getRequestId(): string | undefined`

### LoggerModuleOptions

```typescript
interface LoggerModuleOptions {
  level?: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';
  sanitizeKeys?: string[];
  correlationIdHeader?: string; // 기본값: 'x-correlation-id'
  requestIdHeader?: string; // 기본값: 'x-request-id'
}
```

## 로그 레벨 (Pino 표준)

- `fatal` (60): 애플리케이션 종료가 필요한 치명적 에러
- `error` (50): 에러 및 예외 상황
- `warn` (40): 경고 메시지
- `info` (30): 일반 정보 메시지 (기본값)
- `debug` (20): 디버깅용 상세 정보
- `trace` (10): 매우 상세한 디버깅 정보

## 성능 및 비동기 I/O

### 성능 비교
- **NestJS Logger**: ~10,000 ops/sec (동기 블로킹)
- **Pino (개발)**: ~150,000 ops/sec (동기, Pretty Print)
- **Pino (프로덕션)**: ~500,000 ops/sec (비동기 논블로킹)

### 비동기 모드 (프로덕션)
- **버퍼링**: 4KB 버퍼 사용으로 I/O 최적화
- **논블로킹**: 메인 스레드 블로킹 없음
- **순서 보장**: 단일 스트림 사용으로 로그 순서 유지

## Loki/ELK와 통합

Pino의 표준 JSON 형식으로 출력하므로, Loki의 Promtail이나 FluentBit 등을 통해 쉽게 수집할 수 있습니다.

### EKS/K8s 환경 설정
```yaml
# Deployment 환경변수
env:
  - name: NODE_ENV
    value: production
  - name: LOG_LEVEL
    value: info
  - name: SERVICE_NAME
    value: my-service
```

### Loki 쿼리 예시

```logql
# 특정 correlationId로 전체 요청 추적
{service="my-service"} | json | correlationId="abc-123"

# 에러만 조회
{service="my-service"} | json | level="error"

# 특정 사용자의 모든 활동
{service="my-service"} | json | userId="user-456"
```

## 전체 설정 예제

```typescript
import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggerModule, LoggingInterceptor } from '@example-core/logger';

@Module({
  imports: [
    LoggerModule.forRoot({
      level: process.env.LOG_LEVEL as any || 'info',
      sanitizeKeys: ['password', 'token', 'secret', 'apiKey', '주민등록번호', '비밀번호'],
      correlationIdHeader: 'x-correlation-id',
      // NODE_ENV에 따라 Pino가 자동 최적화:
      // - production: 비동기 I/O, JSON 출력, 최대 성능
      // - development: Pretty Print, 컬러, 읽기 쉬운 포맷
    }),
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor, // 필수! 자동 correlationId 추가
    },
  ],
})
export class AppModule {}
```
