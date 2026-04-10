# 사용자 동기화 API 사용 예시

## 개요
Core 서버에서는 단순히 Keycloak 사용자 정보를 업데이트하는 API만 제공합니다.
각 서비스에서 첫 로그인 판단 및 외부 서비스 연동을 직접 처리합니다.

## API 엔드포인트
```
POST /auth/user-sync
```

## 요청 형식
```json
{
  "userId": "keycloak-user-id",
  "lastName": "홍길동",
  "firstName": ""
}
```

또는

```json
{
  "userId": "keycloak-user-id", 
  "lastName": "홍길동"
}
```

## 네이버웍스 서비스 구현 예시

```typescript
// naverworks 서비스에서
@Injectable()
export class NaverWorksAuthService {
  constructor(
    private readonly naverWorksApi: NaverWorksDirectoryService,
    private readonly httpService: HttpService,
  ) {}

  async handleFirstLogin(keycloakId: string, email: string) {
    // 1. 첫 로그인 여부 판단
    const isFirstLogin = await this.checkFirstLogin(keycloakId);
    
    if (isFirstLogin) {
      // 2. 네이버웍스에서 사용자 정보 조회
      const userInfo = await this.naverWorksApi.getUser(email);
      
      // 3. Core API 호출하여 이름 동기화
      await this.httpService.post(`${CORE_API_URL}/auth/user-sync`, {
        userId: keycloakId,
        lastName: userInfo.userName?.lastName || '', // 전체 이름이 여기 들어감
        firstName: userInfo.userName?.firstName, // 빈 문자열이거나 undefined
      }).toPromise();
    }
  }

  private async checkFirstLogin(keycloakId: string): Promise<boolean> {
    // 첫 로그인 여부 판단 로직
    // 예: DB에서 사용자 정보 확인
    return true; // 구현 필요
  }
}
```

## 장점
- **의존성 분리**: Core는 특정 OAuth 서비스를 몰라도 됨
- **확장성**: 다른 OAuth 서비스도 동일한 패턴으로 처리 가능
- **환경변수 격리**: 각 서비스가 자신의 설정만 관리
- **단일 책임**: Core는 저장, 각 서비스는 자신의 로직만 담당