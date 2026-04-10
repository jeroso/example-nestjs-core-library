# @example-core/server

NestJS 서버 부트스트랩 및 통합 보안, 인증, 예외 처리 모듈입니다.

## 📦 설치

```bash
pnpm add @example-core/server
```

## ✨ 주요 기능

### 🚀 Bootstrap

- ✅ 간편한 NestJS 애플리케이션 부트스트랩
- ✅ Swagger 자동 설정
- ✅ CORS, Helmet 보안 설정
- ✅ Validation 파이프 자동 적용
- ✅ Graceful Shutdown 지원

### 🔐 인증/인가 (Auth)

- ✅ Keycloak 인증 지원
- ✅ AWS Cognito 인증 지원
- ✅ JWT 토큰 검증
- ✅ Role 기반 권한 제어 (RBAC)
- ✅ Role Hierarchy 지원
- ✅ `@Public()`, `@Roles()` 데코레이터

### 🛡️ 보안 (Security)

- ✅ API Key 인증
- ✅ Rate Limiting (전역/엔드포인트별)
- ✅ 암호화/복호화 유틸리티
- ✅ MySQL 호환 암복호화 (레거시 데이터 지원)
- ✅ 비밀번호 해싱 (Argon2)

### ⚠️ 예외 처리 (Exception)

- ✅ 전역 예외 필터
- ✅ 표준화된 에러 응답
- ✅ 커스텀 예외 클래스

### 📄 기타

- ✅ 표준 API 응답 DTO
- ✅ 페이지네이션 DTO
- ✅ 유용한 데코레이터 (`@ClientIp`, `@UserAgent`)
- ✅ Swagger 문서화 지원

## 🚀 빠른 시작

### 1. Bootstrap으로 애플리케이션 시작

```typescript
// main.ts
import { ExampleBootstrap } from '@example-core/server';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await ExampleBootstrap.create(AppModule, {
    server: {
      port: 3000,
      validation: {
        whitelist: true,
        transform: true,
      },
      swagger: {
        enabled: true,
        title: 'My API',
        description: 'API Documentation',
        version: '1.0',
      },
      cors: {
        origin: true,
        credentials: true,
      },
      helmet: {
        enabled: true,
        mode: 'api',
      },
      security: {
        apiKey: {
          header: 'X-API-KEY',
          apiKeys: process.env.API_KEYS?.split(','),
        },
      },
    },
  });

  await ExampleBootstrap.listen(app);
}

bootstrap();
```

### 2. 인증 모듈 설정

#### Keycloak 인증

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { AuthModule } from '@example-core/server';

@Module({
  imports: [
    AuthModule.forRoot({
      keycloak: {
        enabled: true, // 환경 변수에서 자동으로 설정 읽음
        customAttributes: ['staff_id', 'department', 'position'], // 커스텀 속성 지정
      },
      roleHierarchy: {
        roles: ['admin', 'manager', 'user'],
      },
    }),
  ],
})
export class AppModule {}
```

환경 변수 설정:

```bash
KEYCLOAK_SERVER_URL=https://keycloak.example.com
KEYCLOAK_REALM=my-realm
KEYCLOAK_CLIENT_ID=my-client
KEYCLOAK_CLIENT_SECRET=secret
```

**커스텀 속성 사용:**

```typescript
import { Controller, Get } from '@nestjs/common';
import { CurrentUser, AuthenticatedUser } from '@example-core/server';

@Controller('users')
export class UserController {
  @Get('profile')
  async getProfile(@CurrentUser() user: AuthenticatedUser) {
    const staffId = user.customAttributes?.staff_id;
    const department = user.customAttributes?.department;

    return {
      userId: user.userId,
      username: user.username,
      staffId,
      department,
    };
  }
}
```

#### Authorization Code + PKCE 플로우 사용

프론트엔드에서 Keycloak 인증을 위한 PKCE 플로우:

```typescript
// 1. 테스트용 파라미터 생성 (개발용)
const response = await fetch('/auth/keycloak/test-pkce');
const { authUrl, codeVerifier, redirectUri } = await response.json();

// 2. Keycloak 로그인 페이지로 리다이렉트
window.location.href = authUrl;

// 3. 콜백에서 authorization_code 받기
const urlParams = new URLSearchParams(window.location.search);
const authorizationCode = urlParams.get('code');

// 4. 백엔드에 토큰 교환 요청
const tokenResponse = await fetch('/auth/keycloak/code-exchange', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    code: authorizationCode,
    codeVerifier: codeVerifier,
    redirectUri: redirectUri,
  }),
});

const tokens = await tokenResponse.json();
// tokens: { access_token, refresh_token, token_type, expires_in, ... }
```

**API 엔드포인트:**

- `GET /auth/keycloak/test-pkce` - PKCE 테스트용 파라미터 생성 (개발용)
- `POST /auth/keycloak/code-exchange` - PKCE Authorization Code 교환

**토큰 교환 요청:**

```json
{
  "code": "authorization_code_from_keycloak",
  "codeVerifier": "code_verifier_from_test_api",
  "redirectUri": "http://localhost:3000/auth/callback"
}
```

#### AWS Cognito 인증

```typescript
AuthModule.forRoot({
  cognito: {
    enabled: true,
  },
  roleHierarchy: {
    roles: ['admin', 'manager', 'user'],
  },
});
```

환경 변수 설정:

```bash
COGNITO_REGION=ap-northeast-2
COGNITO_USER_POOL_ID=ap-northeast-2_xxxxx
COGNITO_CLIENT_ID=xxxxx
COGNITO_CLIENT_SECRET=xxxxx
```

### 3. 인증/인가 사용

```typescript
import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { KeycloakAuthGuard, Roles, RolesGuard, Public } from '@example-core/server';

@Controller('users')
@UseGuards(KeycloakAuthGuard, RolesGuard)
export class UserController {
  @Get()
  @Roles('admin', 'manager')
  async findAll() {
    // admin 또는 manager만 접근 가능
    return this.userService.findAll();
  }

  @Get('profile')
  async getProfile(@CurrentUser() user: any) {
    // 인증된 사용자만 접근 가능
    return user;
  }

  @Post('public')
  @Public()
  async publicEndpoint() {
    // 인증 없이 접근 가능
    return { message: 'Public endpoint' };
  }
}
```

### 4. Rate Limiting

```typescript
import { Controller, Get } from '@nestjs/common';
import { RateLimit } from '@example-core/server';

@Controller('api')
export class ApiController {
  @Get('limited')
  @RateLimit({ ttl: 60000, limit: 10 }) // 1분에 10번
  async limitedEndpoint() {
    return { message: 'Rate limited endpoint' };
  }
}
```

### 5. API Key 인증

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiKeyGuard } from '@example-core/server';

@Controller('admin')
@UseGuards(ApiKeyGuard)
export class AdminController {
  @Get('stats')
  async getStats() {
    // X-API-KEY 헤더로 인증
    return this.adminService.getStats();
  }
}
```

### 6. 암호화/복호화

#### 기본 암호화 (권장)

```typescript
import { Injectable } from '@nestjs/common';
import { CryptoService } from '@example-core/server';

@Injectable()
export class UserService {
  constructor(private readonly cryptoService: CryptoService) {}

  async encryptSensitiveData(data: string) {
    return this.cryptoService.encrypt(data);
  }

  async decryptSensitiveData(encrypted: string) {
    return this.cryptoService.decrypt(encrypted);
  }
}
```

#### MySQL 호환 암복호화 (레거시 데이터용)

⚠️ **보안 경고**: ECB 모드는 보안에 취약하므로 레거시 MySQL 데이터 호환성을 위해서만 사용하세요.

```typescript
import { Injectable } from '@nestjs/common';
import { CryptoService } from '@example-core/server';

@Injectable()
export class LegacyDataService {
  constructor(private readonly cryptoService: CryptoService) {}

  // MySQL AES_DECRYPT() 함수로 암호화된 데이터 복호화
  async decryptMySQLData(base64EncryptedData: string, key: string) {
    return this.cryptoService.aesDecrypt(base64EncryptedData, key);
  }

  // MySQL AES_ENCRYPT() 함수와 호환되는 암호화
  async encryptForMySQL(plainText: string, key: string) {
    return this.cryptoService.aesEncrypt(plainText, key);
  }

  // 실제 사용 예시: DB에서 암호화된 생년월일 복호화
  async getMemberWithDecryptedBirth(memberId: string) {
    const member = await this.memberRepository.findOne({ id: memberId });

    if (member.encryptedBirth) {
      const decryptedBirth = this.cryptoService.aesDecrypt(
        member.encryptedBirth,
        process.env.MYSQL_ENCRYPTION_KEY,
      );
      return { ...member, birth: decryptedBirth };
    }

    return member;
  }
}
```

**MySQL 호환 암복호화 특징:**

- MySQL의 `AES_ENCRYPT()`, `AES_DECRYPT()` 함수와 완전 호환
- ECB 모드 + PKCS7 패딩 사용
- Base64 인코딩된 결과 반환
- 기존 MySQL 데이터베이스 마이그레이션 시 유용

**보안 모듈 설정:**

```typescript
// app.module.ts 또는 해당 모듈
import { SecurityModule } from '@example-core/server';

@Module({
  imports: [
    SecurityModule.forRootAsync({
      useFactory: (configService: ConfigService) => {
        const secretKey = configService.get<string>('CRYPTO_SECRET_KEY');
        if (!secretKey) {
          throw new Error('CRYPTO_SECRET_KEY environment variable is required');
        }
        return {
          crypto: {
            secretKey,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

환경 변수:

```bash
# 기본 암호화용 (32자 이상 권장)
ENCRYPTION_KEY=your-32-character-secret-key

# MySQL 호환 암복호화용
CRYPTO_SECRET_KEY=your-mysql-compatible-key
```

### 7. 비밀번호 해싱

```typescript
import { Injectable } from '@nestjs/common';
import { HashService } from '@example-core/server';

@Injectable()
export class AuthService {
  constructor(private readonly hashService: HashService) {}

  async register(email: string, password: string) {
    const hashedPassword = await this.hashService.hash(password);
    return this.userRepository.create({ email, password: hashedPassword });
  }

  async validatePassword(password: string, hashedPassword: string) {
    return this.hashService.verify(hashedPassword, password);
  }
}
```

## 📚 API Reference

### Bootstrap 옵션

```typescript
interface BootstrapOptions {
  server?: {
    port?: number | string;
    globalPrefix?: string;
    logLevels?: LogLevel[];
    validation?: {
      whitelist?: boolean;
      transform?: boolean;
      forbidNonWhitelisted?: boolean;
    };
    swagger?: {
      enabled?: boolean;
      title?: string;
      description?: string;
      version?: string;
      path?: string;
    };
    cors?: {
      origin?: string | string[] | boolean;
      credentials?: boolean;
      methods?: string[];
      allowedHeaders?: string[];
    };
    helmet?: {
      enabled?: boolean;
      mode?: 'dev' | 'api' | 'web';
    };
    security?: {
      apiKey?: {
        header?: string;
        apiKeys?: string[];
      };
      crypto?: {
        algorithm?: string;
        secretKey?: string;
      };
    };
    auth?: {
      keycloak?: {
        enabled?: boolean;
      };
      cognito?: {
        enabled?: boolean;
      };
      roleHierarchy?: {
        roles?: string[];
      };
    };
  };
}
```

### 인증 데코레이터

#### `@Public()`

인증 없이 접근 가능한 엔드포인트 표시

```typescript
@Public()
@Get('public')
publicEndpoint() {}
```

#### `@Roles(...roles: string[])`

특정 역할만 접근 가능하도록 제한

```typescript
@Roles('admin', 'manager')
@Get('admin')
adminEndpoint() {}
```

#### `@CurrentUser()`

현재 인증된 사용자 정보 가져오기

```typescript
@Get('me')
getProfile(@CurrentUser() user: any) {
  return user;
}
```

### 보안 데코레이터

#### `@RateLimit(options)`

엔드포인트별 Rate Limiting

```typescript
@RateLimit({ ttl: 60000, limit: 10 })
@Get('limited')
limitedEndpoint() {}
```

### 예외 처리

```typescript
import {
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@example-core/server';

throw new BadRequestException('잘못된 요청입니다');
throw new UnauthorizedException('인증이 필요합니다');
throw new ForbiddenException('권한이 없습니다');
throw new NotFoundException('리소스를 찾을 수 없습니다');
```

## 🔧 고급 설정

### Role Hierarchy

역할 계층 구조를 정의하여 상위 역할이 하위 역할의 권한을 자동으로 포함하도록 설정:

```typescript
AuthModule.forRoot({
  roleHierarchy: {
    roles: ['super-admin', 'admin', 'manager', 'staff', 'user'],
  },
});

// super-admin은 모든 권한 보유
// admin은 manager, staff, user 권한 보유
// manager는 staff, user 권한 보유
```

### 커스텀 API Key 검증

```typescript
import { Injectable } from '@nestjs/common';
import { ApiKeyService } from '@example-core/server';

@Injectable()
export class CustomApiKeyService extends ApiKeyService {
  async validateApiKey(apiKey: string): Promise<boolean> {
    // 데이터베이스에서 API Key 검증
    const key = await this.apiKeyRepository.findOne({ key: apiKey });
    return !!key && key.isActive;
  }
}
```

## 🐛 문제 해결

### Keycloak 인증 실패

환경 변수가 올바르게 설정되었는지 확인:

```bash
echo $KEYCLOAK_SERVER_URL
echo $KEYCLOAK_REALM
echo $KEYCLOAK_CLIENT_ID
```

### Rate Limiting이 작동하지 않음

전역 Rate Limit Guard가 Bootstrap에서 자동으로 등록되므로 별도 설정 불필요. 엔드포인트별로만 `@RateLimit()` 데코레이터 사용.

### API Key 인증 실패

`X-API-KEY` 헤더에 올바른 API Key를 전달했는지 확인:

```bash
curl -H "X-API-KEY: your-api-key" http://localhost:3000/api/admin
```
