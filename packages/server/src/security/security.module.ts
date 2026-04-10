import { Module, DynamicModule, Global } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { SECURITY_MODULE_OPTIONS } from './constants';
import { ApiKeyGuard, OptionalApiKeyGuard } from './guards/api-key.guard';
import { GlobalRateLimitGuard } from './guards/global-rate-limit.guard';
import { SecurityModuleOptions, SecurityModuleAsyncOptions } from './interfaces/security.interface';
import { CryptoService } from './services/crypto.service';
import { HashingService } from './services/hashing.service';
import { HmacService } from './services/hmac.service';

@Global()
@Module({})
export class SecurityModule {
  static forRoot(options: SecurityModuleOptions): DynamicModule {
    return {
      module: SecurityModule,
      providers: [
        {
          provide: SECURITY_MODULE_OPTIONS,
          useValue: options,
        },
        Reflector,
        ApiKeyGuard,
        OptionalApiKeyGuard,
        GlobalRateLimitGuard,
        CryptoService,
        HashingService,
        HmacService,
      ],
      exports: [
        SECURITY_MODULE_OPTIONS,
        ApiKeyGuard,
        OptionalApiKeyGuard,
        GlobalRateLimitGuard,
        CryptoService,
        HashingService,
        HmacService,
      ],
    };
  }

  static forRootAsync(options: SecurityModuleAsyncOptions): DynamicModule {
    return {
      module: SecurityModule,
      imports: options.imports || [],
      providers: [
        {
          provide: SECURITY_MODULE_OPTIONS,
          useFactory: options.useFactory!,
          inject: options.inject || [],
        },
        Reflector,
        ApiKeyGuard,
        OptionalApiKeyGuard,
        GlobalRateLimitGuard,
        CryptoService,
        HashingService,
        HmacService,
      ],
      exports: [
        SECURITY_MODULE_OPTIONS,
        ApiKeyGuard,
        OptionalApiKeyGuard,
        GlobalRateLimitGuard,
        CryptoService,
        HashingService,
        HmacService,
      ],
    };
  }
}
