import { ModuleMetadata, Type } from '@nestjs/common';

import { AuthenticatedUser } from './user.interface';

export interface AuthModuleOptions {
  keycloak?: KeycloakConfig;
  cognito?: CognitoConfig;
  roleHierarchy?: RoleHierarchyConfig;
  enableController?: boolean;
}

export interface RoleHierarchyConfig {
  roles?: string[]; // 역할 계층 (왼쪽이 높은 권한, 오른쪽이 낮은 권한) 예: ['admin', 'manager', 'staff', 'user']
}

export interface AuthModuleOptionsFactory {
  createAuthOptions(): Promise<AuthModuleOptions> | AuthModuleOptions;
}

export interface AuthModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  useExisting?: Type<AuthModuleOptionsFactory>;
  useClass?: Type<AuthModuleOptionsFactory>;
  useFactory?: (...args: any[]) => Promise<AuthModuleOptions> | AuthModuleOptions;
  inject?: any[];
}

export interface KeycloakConfig {
  enabled?: boolean;
  serverUrl?: string;
  realm?: string;
  clientId?: string;
  clientSecret?: string;
  customAttributes?: string[];
  bearerOnly?: boolean;
  publicClient?: boolean;
  confidentialPort?: number;
  sslRequired?: string;
  resource?: string;
  verifyTokenAudience?: boolean;
  credentials?: {
    secret?: string;
  };
}

export interface CognitoConfig {
  enabled?: boolean;
  region?: string;
  userPoolId?: string;
  clientId?: string;
  clientSecret?: string;
  authority?: string;
  identityPoolId?: string;
  jwksUri?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  tokenType?: string;
  user?: any;
}

export interface TokenPayload {
  sub: string;
  username?: string;
  email?: string;
  roles?: string[];
  iat?: number;
  exp?: number;
  iss?: string;
  aud?: string | string[];
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

export enum AuthProvider {
  KEYCLOAK = 'keycloak',
  COGNITO = 'cognito',
}
