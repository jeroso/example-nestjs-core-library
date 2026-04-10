import { DynamicModule, Global, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { GlobalExceptionFilter } from './filters/global-exception.filter';

@Global()
@Module({})
export class ExceptionModule {
  static forRoot(): DynamicModule {
    const providers: any[] = [
      {
        provide: APP_FILTER,
        useClass: GlobalExceptionFilter,
      },
    ];

    return {
      module: ExceptionModule,
      providers,
    };
  }
}
