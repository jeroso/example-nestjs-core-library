import { ModuleMetadata } from '@nestjs/common';

export interface ApiKeyOptions {
  header?: string;
  query?: string;
  apiKeys?: string[];
  validateKey?: (key: string) => Promise<boolean> | boolean;
}

export interface CryptoOptions {
  algorithm?: string;
  secretKey: string;
  iv?: string;
}

export interface SecurityModuleOptions {
  apiKey?: ApiKeyOptions;
  crypto?: CryptoOptions;
  cors?: {
    origin?: string | string[] | boolean;
    credentials?: boolean;
    methods?: string[];
    allowedHeaders?: string[];
    exposedHeaders?: string[];
    maxAge?: number;
    allowPrivateNetwork?: boolean;
  };
  helmet?: {
    contentSecurityPolicy?: boolean | object;
    crossOriginEmbedderPolicy?: boolean;
    crossOriginOpenerPolicy?: boolean;
    crossOriginResourcePolicy?: boolean;
    dnsPrefetchControl?: boolean;
    frameguard?: boolean;
    hidePoweredBy?: boolean;
    hsts?: boolean | object;
    ieNoOpen?: boolean;
    noSniff?: boolean;
    originAgentCluster?: boolean;
    permittedCrossDomainPolicies?: boolean;
    referrerPolicy?: boolean | object;
    xssFilter?: boolean;
  };
}

export interface SecurityModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  useFactory?: (...args: any[]) => Promise<SecurityModuleOptions> | SecurityModuleOptions;
  inject?: any[];
}
