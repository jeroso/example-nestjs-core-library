import { Module, DynamicModule, Global } from '@nestjs/common';

import { CacheService } from './cache.service';
import { CacheInitializer } from './cache.initializer';
import { CACHE_MODULE_OPTIONS } from './constants';
import { CacheModuleOptions } from './interfaces';

// NaverWorks 모듈에서 사용하는 CACHE_SERVICE Symbol
export const CACHE_SERVICE = Symbol('CACHE_SERVICE');

@Global()
@Module({})
export class CacheModule {
  static forRoot(options: CacheModuleOptions = {}): DynamicModule {
    return {
      module: CacheModule,
      imports: [],
      providers: [
        {
          provide: CACHE_MODULE_OPTIONS,
          useValue: options,
        },
        CacheService,
        {
          provide: CACHE_SERVICE,
          useExisting: CacheService,
        },
        CacheInitializer,
      ],
      exports: [CacheService, CACHE_SERVICE],
      global: options.isGlobal ?? true,
    };
  }

  static forRootAsync(options: {
    useFactory: (...args: any[]) => Promise<CacheModuleOptions> | CacheModuleOptions;
    inject?: any[];
    imports?: any[];
    isGlobal?: boolean;
  }): DynamicModule {
    return {
      module: CacheModule,
      imports: [...(options.imports || [])],
      providers: [
        {
          provide: CACHE_MODULE_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject || [],
        },
        CacheService,
        {
          provide: CACHE_SERVICE,
          useExisting: CacheService,
        },
        CacheInitializer,
      ],
      exports: [CacheService, CACHE_SERVICE],
      global: options.isGlobal ?? true,
    };
  }
}
