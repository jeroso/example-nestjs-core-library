# [NestJS] Backend Core Library

Reusable NestJS module monorepo for enterprise backend applications.  
Managed with **pnpm workspaces**, versioned via **Changesets**, published to **GitHub Packages**.

> **Portfolio Project** - Sanitized version of a production core library.

## Tech Stack

`NestJS 11` `TypeScript` `Prisma` `Redis` `Keycloak` `AWS Cognito` `AWS S3` `Pino` `class-validator` `pnpm workspaces` `Changesets`

---

## Packages

| Package | Description |
|---------|-------------|
| `@example-core/server` | Bootstrap, Auth (Keycloak/Cognito), Exception filter, Security (Rate limit, CORS, API key, Crypto), Pagination |
| `@example-core/database` | Prisma ORM with Writer/Reader split, Transaction decorator, Health check |
| `@example-core/cache` | Redis distributed caching with `@Cacheable`, `@CacheEvict`, `@CachePut` decorators + gzip compression |
| `@example-core/logger` | Pino structured logging, Correlation ID (AsyncLocalStorage), `@Log` decorator, Request/Response interceptor |
| `@example-core/storage` | AWS S3 file management, Image processing (Sharp), Presigned URLs |
| `@example-core/validation` | Korean-specific validators - business number, phone, postal code, resident number, password strength |
| `@example-core/utils` | Common pipes - ParseIntWithDefault, Trim |
| `@example-core/naver-works` | Naver Works API - JWT auth, Directory, Board, Bot services |

## Architecture

```
packages/
├── server/          # Auth, Bootstrap, Exception, Security, DTO, Interceptors
│   ├── auth/        #   Keycloak + Cognito strategies, guards, decorators
│   ├── bootstrap/   #   App creation & configuration
│   ├── exception/   #   RFC 7807 error responses
│   └── security/    #   Rate limiting, API key, CORS, HMAC, Crypto
├── database/        # Prisma Writer/Reader split
├── cache/           # Redis + @Cacheable decorator
├── logger/          # Pino + Correlation ID
├── storage/         # S3 + Image processing
├── validation/      # Korean validators
├── utils/           # Common pipes
└── naver-works/     # External API integration
```

## Key Features

**Auth** - Dual strategy support (Keycloak OIDC + AWS Cognito), `@Public`, `@Roles`, `@CurrentUser` decorators

**Database** - Prisma with automatic Writer/Reader routing, `@Transaction` decorator, connection pool management

**Cache** - Method-level caching via decorators with automatic key generation (MD5), gzip compression for large payloads

**Logger** - Structured JSON logging with request correlation tracking across async contexts

**Exception** - Global exception filter with RFC 7807 Problem Details format, business exception hierarchy

## Usage

```typescript
import { Module } from '@nestjs/common';
import { AuthModule } from '@example-core/server';
import { LoggerModule } from '@example-core/logger';
import { DatabaseModule } from '@example-core/database';
import { CacheModule } from '@example-core/cache';

@Module({
  imports: [
    LoggerModule.forRoot({ level: 'info', format: 'json' }),
    AuthModule.forRoot({
      type: 'keycloak',
      keycloak: {
        realm: 'my-realm',
        clientId: 'my-api',
        secret: process.env.KEYCLOAK_SECRET,
        serverUrl: 'https://auth.example.com',
      },
    }),
    DatabaseModule.forRoot(),  // auto-detects Writer/Reader from env
    CacheModule.forRoot({ ttl: 300, host: 'localhost', port: 6379 }),
  ],
})
export class AppModule {}
```

## Development

```bash
nvm use              # Node.js 22
pnpm install         # Install dependencies
pnpm build           # Build all packages
pnpm test            # Run tests
pnpm changeset       # Create changeset
pnpm release         # Version + publish to GitHub Packages
```

## Test Strategy

- **Unit tests (70%)** - All external dependencies mocked, fast feedback
- **Integration tests (20%)** - Key flows with partial real services
- **E2E tests (10%)** - Full API integration with real services
