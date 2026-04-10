import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';
import { PassportStrategy } from '@nestjs/passport';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AUTH_MODULE_OPTIONS } from '../constants';
import { AuthModuleOptions } from '../interfaces/auth.interface';
import { AuthenticatedUser, UserClaims } from '../interfaces/user.interface';

@Injectable()
export class KeycloakStrategy extends PassportStrategy(Strategy, 'keycloak') {
  private readonly options?: AuthModuleOptions;

  constructor(
    private readonly logger: LoggerService,
    @Inject(AUTH_MODULE_OPTIONS) options: AuthModuleOptions,
  ) {
    const keycloakConfig = options?.keycloak;

    if (!keycloakConfig) {
      throw new Error('KeycloakStrategy requires keycloak configuration in AuthModule options');
    }

    // Keycloak JWKS 설정
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 5,
        jwksUri: `${keycloakConfig.serverUrl}/realms/${keycloakConfig.realm}/protocol/openid-connect/certs`,
      }),
      issuer: `${keycloakConfig.serverUrl}/realms/${keycloakConfig.realm}`,
      algorithms: ['RS256'],
      passReqToCallback: true,
    });

    this.options = options;
    this.logger.setContext('KeycloakStrategy');
  }

  async validate(request: any, payload: UserClaims): Promise<AuthenticatedUser> {
    if (!payload || !payload.sub) {
      throw new UnauthorizedException('Invalid Keycloak token');
    }

    // JWT 페이로드 전체 로그 (디버깅용)
    this.logger.info('JWT Payload', { payload });

    // Keycloak 특정 클레임 처리
    const roles = this.extractRoles(payload);
    const permissions = this.extractPermissions(payload);
    const customAttributes = this.extractCustomAttributes(payload);

    this.logger.info('권한 추출 완료', { permissions });

    // Authorization 헤더에서 accessToken 추출
    const authHeader = request.headers.authorization;
    const accessToken = authHeader?.replace('Bearer ', '');

    const user: AuthenticatedUser = {
      userId: payload.sub,
      username: payload.preferred_username || payload.email || '',
      email: payload.email,
      roles,
      permissions,
      customAttributes,
      provider: 'keycloak',
      accessToken,
    };

    return user;
  }

  private extractRoles(payload: UserClaims): string[] {
    const roles: string[] = [];

    // realm_access 역할
    if (payload.realm_access?.roles) {
      roles.push(...payload.realm_access.roles);
    }

    // resource_access 역할
    if (this.options?.keycloak?.clientId && payload.resource_access) {
      const clientRoles = payload.resource_access[this.options.keycloak.clientId];
      if (clientRoles?.roles) {
        roles.push(...clientRoles.roles);
      }
    }

    // 직접 할당된 역할
    if (payload.roles) {
      roles.push(...payload.roles);
    }

    return [...new Set(roles)]; // 중복 제거
  }

  private extractPermissions(payload: UserClaims): string[] {
    const permissions: string[] = [];

    // Keycloak authorization 권한
    if (payload.authorization?.permissions) {
      payload.authorization.permissions.forEach((perm: any) => {
        if (perm.rsname) {
          permissions.push(perm.rsname);
        }
      });
    }

    // 직접 할당된 권한
    if (payload.permissions) {
      permissions.push(...payload.permissions);
    }

    return [...new Set(permissions)]; // 중복 제거
  }

  private extractCustomAttributes(payload: UserClaims): Record<string, any> {
    const customAttributes: Record<string, any> = {};

    // 설정에서 지정한 속성들만 추출
    const attributesToExtract = this.options?.keycloak?.customAttributes || [];

    attributesToExtract.forEach((attr) => {
      if (payload[attr] !== undefined) {
        customAttributes[attr] = payload[attr];
      }
    });

    return customAttributes;
  }
}
