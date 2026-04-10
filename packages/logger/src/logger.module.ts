import { Module, DynamicModule, Global } from '@nestjs/common';

import { LOGGER_MODULE_OPTIONS } from './constants';
import { CorrelationService } from './correlation.service';
import { LoggerModuleOptions } from './interfaces';
import { LoggerService } from './logger.service';

@Global()
@Module({})
export class LoggerModule {
  static forRoot(options: LoggerModuleOptions = {}): DynamicModule {
    return {
      module: LoggerModule,
      providers: [
        {
          provide: LOGGER_MODULE_OPTIONS,
          useValue: options,
        },
        CorrelationService,
        LoggerService,
      ],
      exports: [LoggerService, CorrelationService],
    };
  }

  static forRootAsync(options: {
    useFactory: (...args: any[]) => Promise<LoggerModuleOptions> | LoggerModuleOptions;
    inject?: any[];
    imports?: any[];
  }): DynamicModule {
    return {
      module: LoggerModule,
      imports: options.imports || [],
      providers: [
        {
          provide: LOGGER_MODULE_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject || [],
        },
        CorrelationService,
        LoggerService,
      ],
      exports: [LoggerService, CorrelationService],
    };
  }
}
