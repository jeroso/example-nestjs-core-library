import { Module, DynamicModule, Global } from '@nestjs/common';

import { STORAGE_MODULE_OPTIONS } from './constants';
import { StorageModuleOptions, StorageModuleAsyncOptions } from './interfaces/storage.interface';
import { ImageService } from './services/image.service';
import { S3Service } from './services/s3.service';
import { CdnUtil } from './utils/cdn.util';
import { StorageController } from './controllers/storage.controller';

@Global()
@Module({})
export class StorageModule {
  static forRoot(options: StorageModuleOptions): DynamicModule {
    const controllers = options.enableController !== false ? [StorageController] : [];

    // 컨트롤러 prefix 설정
    if (options.controllerPrefix && controllers.length > 0) {
      Reflect.defineMetadata('path', options.controllerPrefix, StorageController);
    }

    return {
      module: StorageModule,
      controllers,
      providers: [
        {
          provide: STORAGE_MODULE_OPTIONS,
          useValue: options,
        },
        S3Service,
        ImageService,
        CdnUtil,
      ],
      exports: [S3Service, ImageService, CdnUtil, STORAGE_MODULE_OPTIONS],
    };
  }

  static forRootAsync(options: StorageModuleAsyncOptions): DynamicModule {
    return {
      module: StorageModule,
      imports: options.imports || [],
      providers: [
        {
          provide: STORAGE_MODULE_OPTIONS,
          useFactory: async (...args: any[]) => {
            const moduleOptions = await options.useFactory!(...args);

            // 동적으로 컨트롤러 설정
            if (moduleOptions.enableController !== false) {
              if (moduleOptions.controllerPrefix) {
                Reflect.defineMetadata('path', moduleOptions.controllerPrefix, StorageController);
              }
            }

            return moduleOptions;
          },
          inject: options.inject || [],
        },
        S3Service,
        ImageService,
        CdnUtil,
      ],
      exports: [S3Service, ImageService, CdnUtil, STORAGE_MODULE_OPTIONS],
    };
  }
}
