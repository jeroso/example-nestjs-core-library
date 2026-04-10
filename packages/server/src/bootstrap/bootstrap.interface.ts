import { LogLevel } from '@nestjs/common';
import { SwaggerDocumentOptions } from '@nestjs/swagger';

export interface ValidationConfig {
  whitelist?: boolean;
  transform?: boolean;
  forbidNonWhitelisted?: boolean;
  enableDebugMessages?: boolean;
  disableErrorMessages?: boolean;
}

export interface SwaggerConfig {
  enabled?: boolean;
  title?: string;
  description?: string;
  version?: string;
  path?: string;
  customSiteTitle?: string;
  oauth2?: {
    enabled?: boolean;
    authorizationUrl?: string;
    tokenUrl?: string;
    scopes?: Record<string, string>;
    clientId?: string;
  };
  documentOptions?: SwaggerDocumentOptions;
}

export interface CorsConfig {
  origin?: string | string[] | boolean;
  credentials?: boolean;
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  maxAge?: number;
  allowPrivateNetwork?: boolean;
}

export interface HelmetConfig {
  enabled?: boolean;
  mode?: 'dev' | 'api' | 'web';
  customOptions?: any;
}

export interface SecurityConfig {
  apiKey?: {
    header?: string;
    apiKeys?: string[];
  };
  crypto?: {
    algorithm?: string;
    secretKey?: string;
  };
}

export interface KeycloakAuthConfig {
  enabled?: boolean;
  customAttributes?: string[];
}

export interface CognitoAuthConfig {
  enabled?: boolean;
}

export interface AuthConfig {
  keycloak?: KeycloakAuthConfig;
  cognito?: CognitoAuthConfig;
  roleHierarchy?: {
    roles?: string[];
  };
}

export interface ServerConfig {
  port?: number | string;
  logLevels?: LogLevel[];
  validation?: ValidationConfig;
  swagger?: SwaggerConfig;
  globalPrefix?: string;
  cors?: CorsConfig;
  helmet?: HelmetConfig;
  security?: SecurityConfig;
  auth?: AuthConfig;
}

export interface BootstrapOptions {
  server?: ServerConfig;
}
