# @example-core/naver-works

네이버웍스(NAVER WORKS) API를 NestJS에서 쉽게 사용할 수 있도록 제공하는 모듈입니다.

## 특징

- JWT(서비스 계정) 기반 인증
- 자동 토큰 갱신 및 관리
- Directory API 지원 (조직/구성원 정보)
- TypeScript 완벽 지원
- NestJS Dependency Injection 활용

## 설치

```bash
pnpm add @example-core/naver-works
```

## 사전 준비

네이버웍스 Developer Console에서 다음 정보를 발급받아야 합니다:

1. **Client ID**: 앱의 클라이언트 ID
2. **Client Secret**: 앱의 클라이언트 시크릿
3. **Service Account**: 서비스 계정 이메일 (예: `xxxxx@company.com`)
4. **Private Key**: 서비스 계정의 Private Key (PEM 형식)

자세한 내용은 [네이버웍스 인증 문서](https://developers.worksmobile.com/kr/docs/auth-jwt)를 참고하세요.

## 사용법

### 1. 모듈 등록

#### 동기 방식

```typescript
import { Module } from '@nestjs/common';
import { NaverWorksModule } from '@example-core/naver-works';

@Module({
  imports: [
    NaverWorksModule.forRoot({
      clientId: 'YOUR_CLIENT_ID',
      clientSecret: 'YOUR_CLIENT_SECRET',
      serviceAccount: 'serviceaccount@company.com',
      privateKey: `-----BEGIN PRIVATE KEY-----
YOUR_PRIVATE_KEY_HERE
-----END PRIVATE KEY-----`,
      tokenExpiration: 3600, // 선택사항, 기본값 3600초
    }),
  ],
})
export class AppModule {}
```

#### 비동기 방식 (ConfigService 사용)

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NaverWorksModule } from '@example-core/naver-works';

@Module({
  imports: [
    ConfigModule.forRoot(),
    NaverWorksModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        clientId: configService.get('NAVER_WORKS_CLIENT_ID'),
        clientSecret: configService.get('NAVER_WORKS_CLIENT_SECRET'),
        serviceAccount: configService.get('NAVER_WORKS_SERVICE_ACCOUNT'),
        privateKey: configService.get('NAVER_WORKS_PRIVATE_KEY'),
      }),
    }),
  ],
})
export class AppModule {}
```

### 2. Directory API 사용

```typescript
import { Injectable } from '@nestjs/common';
import { NaverWorksDirectoryService } from '@example-core/naver-works';

@Injectable()
export class OrganizationService {
  constructor(
    private readonly naverWorksDirectory: NaverWorksDirectoryService,
  ) {}

  // 구성원 목록 조회
  async getAllMembers() {
    return await this.naverWorksDirectory.getMemberList({
      limit: 100,
    });
  }

  // 특정 구성원 정보 조회
  async getMember(userId: string) {
    return await this.naverWorksDirectory.getMember(userId);
  }

  // 구성원 검색
  async searchMembers(query: string) {
    return await this.naverWorksDirectory.searchMembers(query, {
      limit: 50,
    });
  }

  // 조직 목록 조회
  async getOrganizations() {
    return await this.naverWorksDirectory.getOrganizationList();
  }

  // 특정 조직 정보 조회
  async getOrganization(orgUnitId: string) {
    return await this.naverWorksDirectory.getOrganization(orgUnitId);
  }

  // 조직의 하위 조직 조회
  async getSubOrganizations(orgUnitId: string) {
    return await this.naverWorksDirectory.getSubOrganizations(orgUnitId);
  }

  // 조직의 구성원 조회
  async getOrganizationMembers(orgUnitId: string) {
    return await this.naverWorksDirectory.getOrganizationMembers(orgUnitId);
  }

  // 그룹 목록 조회
  async getGroups() {
    return await this.naverWorksDirectory.getGroupList();
  }

  // 특정 그룹 정보 조회
  async getGroup(groupId: string) {
    return await this.naverWorksDirectory.getGroup(groupId);
  }

  // 그룹의 구성원 조회
  async getGroupMembers(groupId: string) {
    return await this.naverWorksDirectory.getGroupMembers(groupId);
  }
}
```

### 3. 직접 인증 서비스 사용

```typescript
import { Injectable } from '@nestjs/common';
import { NaverWorksAuthService } from '@example-core/naver-works';

@Injectable()
export class CustomService {
  constructor(private readonly authService: NaverWorksAuthService) {}

  async getAccessToken() {
    // 자동으로 토큰을 발급하거나 갱신합니다
    const token = await this.authService.getAccessToken('directory.read');
    return token;
  }

  async refreshToken() {
    // 강제로 토큰 갱신
    const newToken = await this.authService.refreshAccessToken();
    return newToken;
  }

  async revokeToken() {
    // 토큰 만료
    await this.authService.revokeToken();
  }
}
```

## API 레퍼런스

### NaverWorksDirectoryService

#### 구성원 관련

##### `getMemberList(options?: MemberListOptions): Promise<MemberListResponse>`

구성원 목록을 조회합니다.

**옵션:**

- `orgUnitId`: 조직 ID로 필터링
- `query`: 검색어
- `limit`: 페이지 크기 (최대 1000)
- `cursor`: 페이지 토큰

##### `getMember(userId: string): Promise<Member>`

특정 구성원의 상세 정보를 조회합니다.

##### `searchMembers(query: string, options?: Omit<MemberListOptions, 'query'>): Promise<MemberListResponse>`

구성원을 검색합니다.

#### 조직 관련

##### `getOrganizationList(options?: OrganizationListOptions): Promise<OrganizationListResponse>`

조직 목록을 조회합니다.

**옵션:**

- `parentOrgUnitId`: 상위 조직 ID
- `limit`: 페이지 크기
- `cursor`: 페이지 토큰

##### `getOrganization(orgUnitId: string): Promise<Organization>`

특정 조직의 상세 정보를 조회합니다.

##### `getSubOrganizations(orgUnitId: string): Promise<Organization[]>`

특정 조직의 하위 조직 목록을 조회합니다.

##### `getOrganizationMembers(orgUnitId: string, options?: Omit<MemberListOptions, 'orgUnitId'>): Promise<MemberListResponse>`

특정 조직의 구성원 목록을 조회합니다.

#### 그룹 관련

##### `getGroupList(options?: GroupListOptions): Promise<GroupListResponse>`

그룹 목록을 조회합니다.

**옵션:**

- `query`: 검색어
- `limit`: 페이지 크기
- `cursor`: 페이지 토큰

##### `getGroup(groupId: string): Promise<Group>`

특정 그룹의 상세 정보를 조회합니다.

##### `getGroupMembers(groupId: string, options?: { limit?: number; cursor?: string }): Promise<MemberListResponse>`

특정 그룹의 구성원 목록을 조회합니다.

### NaverWorksAuthService

#### `getAccessToken(scope?: string): Promise<string>`

Access Token을 가져옵니다. 만료되었으면 자동으로 갱신합니다.

**기본 scope:** `directory.read`

#### `refreshAccessToken(): Promise<string>`

Refresh Token을 사용하여 Access Token을 갱신합니다.

#### `revokeToken(): Promise<void>`

토큰을 만료시킵니다.

## 주의사항

### 서비스 계정 제약사항

서비스 계정으로는 다음 API를 사용할 수 없습니다:

- 그룹 노트 (group.note)
- 메일 (mail) - 단, 마이그레이션 및 포워딩은 가능
- 드라이브 (file)
- 할 일 (task)
- 설문 (form)

### userId 파라미터

- 서비스 계정 사용 시 `me` 키워드를 사용할 수 없습니다
- 항상 명시적으로 사용자 이메일이나 ID를 지정해야 합니다

```typescript
// ❌ 서비스 계정에서는 불가능
await directoryService.getMember('me');

// ✅ 올바른 사용법
await directoryService.getMember('user@company.com');
```

### 페이징 처리

대량의 데이터를 조회할 때는 페이징을 사용하세요:

```typescript
let cursor: string | undefined;
const allMembers = [];

do {
  const response = await directoryService.getMemberList({
    limit: 1000,
    cursor,
  });

  allMembers.push(...response.members);
  cursor = response.nextCursor;
} while (cursor);

console.log(`총 ${allMembers.length}명의 구성원 조회 완료`);
```

## 환경 변수 예시

```.env
NAVER_WORKS_CLIENT_ID=your_client_id
NAVER_WORKS_CLIENT_SECRET=your_client_secret
NAVER_WORKS_SERVICE_ACCOUNT=serviceaccount@company.com
NAVER_WORKS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----"
NAVER_WORKS_DOMAIN_ID=10000001
```

> **참고**: `NAVER_WORKS_DOMAIN_ID`는 하위 호환성을 위한 환경변수입니다. 새로운 `getUsers()` 메서드를 사용할 경우 직접 domainId를 파라미터로 전달할 수 있습니다.

## 사용 예시

### 조직도 전체 조회

```typescript
async getFullOrganizationTree() {
  const rootOrgs = await this.naverWorksDirectory.getOrganizationList();

  const tree = [];
  for (const org of rootOrgs.orgUnits) {
    const subOrgs = await this.naverWorksDirectory.getSubOrganizations(org.orgUnitId);
    const members = await this.naverWorksDirectory.getOrganizationMembers(org.orgUnitId);

    tree.push({
      ...org,
      children: subOrgs,
      members: members.members,
    });
  }

  return tree;
}
```

### 특정 이름으로 구성원 찾기

```typescript
async findUserByName(name: string) {
  const result = await this.naverWorksDirectory.searchMembers(name);

  if (result.members.length === 0) {
    throw new NotFoundException(`구성원을 찾을 수 없습니다: ${name}`);
  }

  return result.members[0];
}
```

## 라이선스

MIT

## 참고 자료

- [네이버웍스 API 문서](https://developers.worksmobile.com/kr/docs/api)
- [네이버웍스 인증 문서](https://developers.worksmobile.com/kr/docs/auth)
- [네이버웍스 Directory API](https://developers.worksmobile.com/kr/docs/directory)
