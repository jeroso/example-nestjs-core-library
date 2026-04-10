/**
 * 네이버웍스 모듈 설정 옵션
 */
export interface NaverWorksModuleOptions {
  /**
   * Developer Console에서 발급받은 Client ID
   */
  clientId: string;

  /**
   * Developer Console에서 발급받은 Client Secret
   */
  clientSecret: string;

  /**
   * 서비스 계정 이메일 (예: xxxxx@example.com)
   */
  serviceAccount: string;

  /**
   * Developer Console에서 발급받은 Private Key (PEM 형식)
   */
  privateKey: string;

  /**
   * Access Token 유효 기간 (초 단위, 최대 3600)
   * @default 3600
   */
  tokenExpiration?: number;

  /**
   * API 기본 URL
   * @default 'https://www.worksapis.com'
   */
  apiBaseUrl?: string;

  /**
   * 인증 서버 URL
   * @default 'https://auth.worksmobile.com'
   */
  authBaseUrl?: string;

  /**
   * 도메인 ID
   */
  domainId: number;

  /**
   * OAuth Scopes (Developer Console에서 설정한 scope 목록)
   * 예: ['directory.read', 'orgunit.read', 'user.read', 'user.profile.read']
   */
  scopes: string[];
}

/**
 * 네이버웍스 비동기 모듈 설정 옵션
 */
export interface NaverWorksModuleAsyncOptions {
  useFactory: (...args: any[]) => Promise<NaverWorksModuleOptions> | NaverWorksModuleOptions;
  inject?: any[];
}
