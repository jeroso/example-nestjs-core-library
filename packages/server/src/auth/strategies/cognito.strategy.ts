import { Inject, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import * as jwksRsa from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AUTH_MODULE_OPTIONS } from '../constants';
import { AuthModuleOptions } from '../interfaces/auth.interface';
import { AuthenticatedUser, UserClaims } from '../interfaces/user.interface';

@Injectable()
export class CognitoStrategy extends PassportStrategy(Strategy, 'cognito') {
  constructor(@Optional() @Inject(AUTH_MODULE_OPTIONS) options?: AuthModuleOptions) {
    const cognitoConfig = options?.cognito;
    if (!cognitoConfig) {
      // Cognito가 설정되지 않은 경우 기본값으로 초기화
      super({
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        ignoreExpiration: false,
        secretOrKey: 'dummy-key', // Passport가 필요로 하는 최소 설정
        passReqToCallback: true,
      });
      return;
    }

    const jwksUri =
      cognitoConfig.jwksUri ||
      `https://cognito-idp.${cognitoConfig.region}.amazonaws.com/${cognitoConfig.userPoolId}/.well-known/jwks.json`;

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri,
      }),
      issuer: `https://cognito-idp.${cognitoConfig.region}.amazonaws.com/${cognitoConfig.userPoolId}`,
      audience: cognitoConfig.clientId,
      algorithms: ['RS256'],
      passReqToCallback: true,
    });
  }

  async validate(_request: any, payload: UserClaims): Promise<AuthenticatedUser> {
    if (!payload || !payload.sub) {
      throw new UnauthorizedException('Invalid Cognito token');
    }

    // token_use 확인 (access 또는 id 토큰)
    if (payload.token_use && !['access', 'id'].includes(payload.token_use)) {
      throw new UnauthorizedException('Invalid token use');
    }

    // Cognito 특정 클레임 처리
    const roles = this.extractRoles(payload);
    const permissions = this.extractPermissions(payload);

    const user: AuthenticatedUser = {
      userId: payload.sub,
      username: payload['cognito:username'] || payload.username || payload.email || '',
      email: payload.email,
      roles,
      permissions,
      provider: 'cognito',
    };

    return user;
  }

  private extractRoles(payload: UserClaims): string[] {
    const roles: string[] = [];

    // Cognito 그룹을 역할로 매핑
    if (payload['cognito:groups']) {
      roles.push(...payload['cognito:groups']);
    }

    // 커스텀 역할 속성
    if (payload['custom:roles']) {
      const customRoles =
        typeof payload['custom:roles'] === 'string'
          ? payload['custom:roles'].split(',')
          : payload['custom:roles'];
      roles.push(...customRoles);
    }

    // 직접 할당된 역할
    if (payload.roles) {
      roles.push(...payload.roles);
    }

    return [...new Set(roles)]; // 중복 제거
  }

  private extractPermissions(payload: UserClaims): string[] {
    const permissions: string[] = [];

    // 커스텀 권한 속성
    if (payload['custom:permissions']) {
      const customPermissions =
        typeof payload['custom:permissions'] === 'string'
          ? payload['custom:permissions'].split(',')
          : payload['custom:permissions'];
      permissions.push(...customPermissions);
    }

    // 스코프를 권한으로 매핑
    if (payload.scope) {
      const scopes = payload.scope.split(' ');
      permissions.push(...scopes);
    }

    // 직접 할당된 권한
    if (payload.permissions) {
      permissions.push(...payload.permissions);
    }

    return [...new Set(permissions)]; // 중복 제거
  }
}
