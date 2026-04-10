# Simple Database Example

새로운 `DatabaseModule.forRoot()` 방식을 사용하는 간단한 예제입니다.

## 특징

- ✅ **별도 Provider 설정 불필요** - `DatabaseModule.forRoot()`만 사용
- ✅ **Writer/Reader 자동 분리** - 환경 변수로 간단 설정
- ✅ **PrismaClient 자동 주입** - 수동 설정 없음
- ✅ **완전한 타입 안전성** - 패키지의 스키마 사용
- ✅ **완전 자동화** - Docker로 테이블 + 데이터 자동 생성
- ✅ **캐싱 지원** - Redis 기반 자동 캐싱
- ✅ **검증 강화** - 한국 특화 검증 기능
- ✅ **테스트 엔드포인트** - validation-test 모듈 포함

## 실행 방법

### 🚀 완전 자동화 (권장)

```bash
# 1. 루트에서 패키지 빌드 (최초 1회)
cd /path/to/example-nestjs-core
pnpm install
pnpm build

# 2. example 이동
cd example

# 3. 의존성 설치
pnpm install

# 4. Docker 실행 (MySQL + Redis)
docker-compose up -d

# 5. 애플리케이션 실행
pnpm start:dev
```

**끝! 이제 바로 사용 가능합니다.**

### 📋 개별 명령어 (문제 해결용)

```bash
# 루트에서 전체 패키지 빌드
pnpm build

# Docker 컨테이너만 실행
pnpm db:setup

# 샘플 데이터만 추가 생성 (필요시)
pnpm db:seed

# 전체 초기화 (문제 발생시)
docker-compose down -v
docker-compose up -d
```

## 접속 정보

- **API**: http://localhost:3001/api
- **Swagger 문서**: http://localhost:3001/api/docs
- **헬스체크**: http://localhost:3001/api/health

## API 엔드포인트

### 헬스체크
- `GET /api` - Hello World
- `GET /api/health` - 애플리케이션 및 데이터베이스 상태

### 회원 관리 (캐싱 적용)
- `GET /api/members` - 회원 목록 조회 (5분 캐시)
- `GET /api/members/:id` - 특정 회원 조회 (10분 캐시)
- `POST /api/members` - 회원 생성 (캐시 무효화)
- `PUT /api/members/:id` - 회원 수정 (캐시 무효화)
- `DELETE /api/members/:id` - 회원 삭제/탈퇴 처리 (캐시 무효화)
- `GET /api/members/stats/summary` - 회원 통계 (15분 캐시)

### 검증 테스트 (@Public 적용)
- `POST /api/validation-test/validate` - 한국 특화 검증 테스트
- `POST /api/validation-test/format-phone` - 전화번호 포맷팅
- `POST /api/validation-test/validate-business` - 사업자등록번호 검증

## 핵심 코드

### App Module (설정)

```typescript
@Module({
  imports: [
    // 데이터베이스 설정
    DatabaseModule.forRoot({
      isGlobal: true,
      enableReader: true,
      writerUrl: process.env.DATABASE_URL,
      readerUrl: process.env.DATABASE_READER_URL,
    }),
    // 캐시 설정
    CacheModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB),
      },
      ttl: parseInt(process.env.CACHE_TTL),
      keyPrefix: 'example',
      namespace: process.env.NODE_ENV,
      enableCompression: true,
      compressionThreshold: 10240,
    }),
    // 검증 모듈
    ValidationModule,
  ],
})
```

### Service (사용)

```typescript
@Injectable()
export class MembersService {
  constructor(
    private readonly database: DatabaseService,
    private readonly readerService: DatabaseReaderService,
    private readonly logger: LoggerService,
  ) {
    this.writer = this.database.getClient();
    this.reader = this.readerService?.getClient() || this.writer;
  }

  @Cacheable({
    key: 'members:all',
    ttl: 300,
  })
  async findAll() {
    // 캐싱이 자동 적용됨
  }

  @CacheEvict({ key: 'members:*' })
  async create(dto: CreateMemberDto) {
    // 생성 시 관련 캐시 자동 무효화
  }
}
```

### DTO (검증)

```typescript
export class CreateMemberDto {
  @IsNotEmpty({ message: '회원 ID는 필수입니다' })
  @MinLength(3, { message: '회원 ID는 최소 3자 이상이어야 합니다' })
  @MaxLength(20, { message: '회원 ID는 최대 20자까지 가능합니다' })
  memId: string;

  @IsOptional()
  @IsEmail({}, { message: '올바른 이메일 형식이 아닙니다' })
  memEmail?: string;

  @IsOptional()
  @IsStrongPassword({}, { message: '비밀번호는 8자 이상, 영문/숫자/특수문자를 포함해야 합니다' })
  password?: string;
}
```

## 환경 설정

```env
# 데이터베이스
DATABASE_URL=mysql://example_user:example_password@localhost:3306/example_db
DATABASE_READER_URL=mysql://example_user:example_password@localhost:3307/example_db

# Redis 캐시
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
CACHE_TTL=300
```

## 기존 방식과 비교

| 구분 | 기존 방식 | 새로운 방식 |
|------|----------|------------|
| 설정 파일 | database.provider.ts + database.module.ts | 없음 |
| App Module | AppDatabaseModule import | DatabaseModule.forRoot() |
| PrismaClient | 수동 생성 및 주입 | 자동 생성 및 주입 |
| 캐싱 | 수동 구현 | @Cacheable/@CacheEvict 데코레이터 |
| 검증 | 기본 class-validator | 한국 특화 검증 추가 |
| 데이터베이스 설정 | 수동 스키마 적용 | Docker로 자동 생성 |
| 코드 라인 | ~100줄 | ~20줄 |

## 테스트

```bash
# 단위 테스트
pnpm test

# E2E 테스트
pnpm test:e2e

# 빌드 테스트
pnpm build
```

## 문제 해결

### 패키지 빌드 문제
```bash
# 루트에서 전체 패키지 재빌드
cd /path/to/example-nestjs-core
pnpm clean
pnpm install
pnpm build
```

### Docker 컨테이너 재시작
```bash
docker-compose restart mysql-writer mysql-reader redis
```

### 완전 초기화
```bash
docker-compose down -v
docker-compose up -d
```

### 로그 확인
```bash
docker-compose logs -f mysql-writer
docker-compose logs -f mysql-reader
docker-compose logs -f redis
```

**결론**: 새로운 방식이 훨씬 간단하고 강력한 기능을 제공합니다!
