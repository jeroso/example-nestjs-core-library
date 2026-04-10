import { DynamicModule, Module, Provider } from '@nestjs/common';
import { HttpModule, HttpService } from '@nestjs/axios';
import { CACHE_SERVICE } from '@example-core/cache';

import { NaverWorksModuleOptions, NaverWorksModuleAsyncOptions } from './interfaces';
import { NaverWorksAuthService } from './auth';
import { NaverWorksDirectoryService } from './directory';
import { NaverWorksBoardService } from './board';
import { NaverWorksBotService } from './bot';
import { NAVER_WORKS_MODULE_OPTIONS } from './constants';

/**
 * 네이버웍스 모듈
 */
@Module({})
export class NaverWorksModule {
  /**
   * 동기 설정으로 모듈 등록
   * @param options 네이버웍스 모듈 옵션
   */
  static forRoot(options: NaverWorksModuleOptions): DynamicModule {
    return {
      module: NaverWorksModule,
      imports: [HttpModule],
      providers: [
        {
          provide: NAVER_WORKS_MODULE_OPTIONS,
          useValue: options,
        },
        {
          provide: NaverWorksAuthService,
          useFactory: (httpService, cacheService) => {
            return new NaverWorksAuthService(httpService, options, cacheService);
          },
          inject: [HttpService, CACHE_SERVICE],
        },
        {
          provide: NaverWorksDirectoryService,
          useFactory: (httpService, authService) => {
            return new NaverWorksDirectoryService(httpService, authService, options);
          },
          inject: [HttpService, NaverWorksAuthService],
        },
        {
          provide: NaverWorksBoardService,
          useFactory: (httpService, authService) => {
            return new NaverWorksBoardService(httpService, authService, options);
          },
          inject: [HttpService, NaverWorksAuthService],
        },
        {
          provide: NaverWorksBotService,
          useFactory: (httpService, authService) => {
            return new NaverWorksBotService(httpService, authService, options);
          },
          inject: [HttpService, NaverWorksAuthService],
        },
      ],
      exports: [
        NaverWorksAuthService,
        NaverWorksDirectoryService,
        NaverWorksBoardService,
        NaverWorksBotService,
      ],
    };
  }

  /**
   * 비동기 설정으로 모듈 등록
   * @param options 비동기 모듈 옵션
   */
  static forRootAsync(options: NaverWorksModuleAsyncOptions): DynamicModule {
    const optionsProvider: Provider = {
      provide: NAVER_WORKS_MODULE_OPTIONS,
      useFactory: options.useFactory,
      inject: options.inject || [],
    };

    return {
      module: NaverWorksModule,
      imports: [HttpModule],
      providers: [
        optionsProvider,
        {
          provide: NaverWorksAuthService,
          useFactory: (httpService, moduleOptions: NaverWorksModuleOptions, cacheService) => {
            return new NaverWorksAuthService(httpService, moduleOptions, cacheService);
          },
          inject: [HttpService, NAVER_WORKS_MODULE_OPTIONS, CACHE_SERVICE],
        },
        {
          provide: NaverWorksDirectoryService,
          useFactory: (
            httpService,
            authService: NaverWorksAuthService,
            moduleOptions: NaverWorksModuleOptions,
          ) => {
            return new NaverWorksDirectoryService(httpService, authService, moduleOptions);
          },
          inject: [HttpService, NaverWorksAuthService, NAVER_WORKS_MODULE_OPTIONS],
        },
        {
          provide: NaverWorksBoardService,
          useFactory: (
            httpService,
            authService: NaverWorksAuthService,
            moduleOptions: NaverWorksModuleOptions,
          ) => {
            return new NaverWorksBoardService(httpService, authService, moduleOptions);
          },
          inject: [HttpService, NaverWorksAuthService, NAVER_WORKS_MODULE_OPTIONS],
        },
        {
          provide: NaverWorksBotService,
          useFactory: (
            httpService,
            authService: NaverWorksAuthService,
            moduleOptions: NaverWorksModuleOptions,
          ) => {
            return new NaverWorksBotService(httpService, authService, moduleOptions);
          },
          inject: [HttpService, NaverWorksAuthService, NAVER_WORKS_MODULE_OPTIONS],
        },
      ],
      exports: [
        NaverWorksAuthService,
        NaverWorksDirectoryService,
        NaverWorksBoardService,
        NaverWorksBotService,
      ],
    };
  }
}
