import { Injectable } from '@nestjs/common';

/**
 * 토큰 블랙리스트 관리 서비스
 * 외부 인증 제공자(Keycloak, Cognito)의 토큰을 무효화하기 위한 블랙리스트 관리
 * 실제 구현에서는 Redis 또는 데이터베이스를 사용하여 관리
 */
@Injectable()
export class TokenService {
  // 블랙리스트 저장소 (실제로는 Redis 사용 권장)
  private readonly blacklistedTokens = new Map<string, Date>();
  // 사용자별 블랙리스트 (로그아웃 시 해당 사용자의 모든 토큰 무효화)
  private readonly userBlacklist = new Map<string, Date>();

  constructor() {
    // 주기적으로 만료된 블랙리스트 항목 정리
    setInterval(() => this.cleanupExpiredBlacklist(), 60000); // 1분마다
  }

  /**
   * 토큰을 블랙리스트에 추가 (외부 인증 제공자 토큰 무효화용)
   */
  async blacklistToken(token: string, expiresAt?: Date): Promise<void> {
    const expiry = expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000); // 기본 24시간
    this.blacklistedTokens.set(token, expiry);
  }

  /**
   * 토큰이 블랙리스트에 있는지 확인
   */
  async isTokenBlacklisted(token: string): Promise<boolean> {
    const expiry = this.blacklistedTokens.get(token);
    if (!expiry) {
      return false;
    }

    // 만료된 경우 제거하고 false 반환
    if (new Date() > expiry) {
      this.blacklistedTokens.delete(token);
      return false;
    }

    return true;
  }

  /**
   * 사용자의 모든 토큰을 블랙리스트에 추가 (로그아웃 시)
   */
  async blacklistUserTokens(userId: string, expiresAt?: Date): Promise<void> {
    const expiry = expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000); // 기본 24시간
    this.userBlacklist.set(userId, expiry);
  }

  /**
   * 사용자가 블랙리스트에 있는지 확인
   */
  async isUserBlacklisted(userId: string): Promise<boolean> {
    const expiry = this.userBlacklist.get(userId);
    if (!expiry) {
      return false;
    }

    // 만료된 경우 제거하고 false 반환
    if (new Date() > expiry) {
      this.userBlacklist.delete(userId);
      return false;
    }

    return true;
  }

  /**
   * 특정 토큰을 블랙리스트에서 제거
   */
  async removeFromBlacklist(token: string): Promise<void> {
    this.blacklistedTokens.delete(token);
  }

  /**
   * 특정 사용자를 블랙리스트에서 제거
   */
  async removeUserFromBlacklist(userId: string): Promise<void> {
    this.userBlacklist.delete(userId);
  }

  /**
   * 만료된 블랙리스트 항목 정리
   */
  private cleanupExpiredBlacklist(): void {
    const now = new Date();

    // 토큰 블랙리스트 정리
    for (const [token, expiry] of this.blacklistedTokens.entries()) {
      if (now > expiry) {
        this.blacklistedTokens.delete(token);
      }
    }

    // 사용자 블랙리스트 정리
    for (const [userId, expiry] of this.userBlacklist.entries()) {
      if (now > expiry) {
        this.userBlacklist.delete(userId);
      }
    }
  }

  /**
   * 블랙리스트 상태 조회 (디버깅용)
   */
  async getBlacklistStats(): Promise<{
    tokenCount: number;
    userCount: number;
  }> {
    return {
      tokenCount: this.blacklistedTokens.size,
      userCount: this.userBlacklist.size,
    };
  }

  /**
   * 모든 블랙리스트 초기화 (테스트용)
   */
  async clearAllBlacklists(): Promise<void> {
    this.blacklistedTokens.clear();
    this.userBlacklist.clear();
  }
}
