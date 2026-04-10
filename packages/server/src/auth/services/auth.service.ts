import { Injectable } from '@nestjs/common';

import { AuthenticatedUser } from '../interfaces/user.interface';
import { TokenService } from './token.service';

/**
 * 인증 서비스
 * 외부 인증 제공자(Keycloak, Cognito)와의 통합을 위한 헬퍼 서비스
 * JWT 자체 발급 기능은 제거되었음
 */
@Injectable()
export class AuthService {
  constructor(private readonly tokenService: TokenService) {}

  /**
   * 로그아웃 (사용자의 모든 토큰 블랙리스트 추가)
   * 외부 인증 제공자의 토큰을 로컬에서 무효화
   */
  async logout(userId: string, token?: string): Promise<void> {
    // 특정 토큰 블랙리스트 추가
    if (token) {
      await this.tokenService.blacklistToken(token);
    }

    // 사용자의 모든 토큰 블랙리스트 추가
    await this.tokenService.blacklistUserTokens(userId);
  }

  /**
   * 토큰 블랙리스트 확인
   * 외부 인증 제공자의 토큰이 블랙리스트에 있는지 확인
   */
  async isTokenValid(token: string, userId?: string): Promise<boolean> {
    // 토큰이 블랙리스트에 있는지 확인
    const isBlacklisted = await this.tokenService.isTokenBlacklisted(token);
    if (isBlacklisted) {
      return false;
    }

    // 사용자가 블랙리스트에 있는지 확인
    if (userId) {
      const isUserBlacklisted = await this.tokenService.isUserBlacklisted(userId);
      if (isUserBlacklisted) {
        return false;
      }
    }

    return true;
  }

  /**
   * 사용자 권한 확인
   */
  async validateUserPermissions(
    user: AuthenticatedUser,
    requiredRoles?: string[],
    requiredPermissions?: string[],
  ): Promise<boolean> {
    // 역할 확인
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole = requiredRoles.some((role) => user.roles?.includes(role));
      if (!hasRole) {
        return false;
      }
    }

    // 권한 확인
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = requiredPermissions.every((permission) =>
        user.permissions?.includes(permission),
      );
      if (!hasPermission) {
        return false;
      }
    }

    return true;
  }
}
