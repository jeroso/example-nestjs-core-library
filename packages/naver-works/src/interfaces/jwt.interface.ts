/**
 * JWT Payload 구조
 */
export interface JwtPayload {
  /**
   * Issuer - Client ID
   */
  iss: string;

  /**
   * Subject - 서비스 계정 이메일
   */
  sub: string;

  /**
   * Issued At - JWT 생성 시간 (Unix timestamp, 초 단위)
   */
  iat: number;

  /**
   * Expiration Time - JWT 만료 시간 (Unix timestamp, 초 단위)
   */
  exp: number;
}

/**
 * 네이버웍스 Access Token 응답
 */
export interface NaverWorksTokenResponse {
  /**
   * Access Token
   */
  access_token: string;

  /**
   * Refresh Token
   */
  refresh_token: string;

  /**
   * 토큰 타입 (Bearer)
   */
  token_type: string;

  /**
   * Access Token 유효 기간 (초 단위)
   */
  expires_in: number;

  /**
   * 토큰 사용 가능한 Scope
   */
  scope: string;
}

/**
 * 저장된 토큰 정보
 */
export interface StoredToken {
  /**
   * Access Token
   */
  accessToken: string;

  /**
   * Refresh Token
   */
  refreshToken: string;

  /**
   * 토큰 발급 시간 (Unix timestamp, 밀리초 단위)
   */
  issuedAt: number;

  /**
   * 토큰 만료 시간 (Unix timestamp, 밀리초 단위)
   */
  expiresAt: number;

  /**
   * Scope
   */
  scope: string;
}
