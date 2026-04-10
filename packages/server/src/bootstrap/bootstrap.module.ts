import { DynamicModule, Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ExceptionModule } from '../exception/exception.module';
import { BootstrapOptions } from './bootstrap.interface';

@Module({})
export class BootstrapModule {
  static forRoot(options: BootstrapOptions = {}): DynamicModule {
    const imports: any[] = [ExceptionModule.forRoot()];

    // Auth 설정이 있으면 AuthModule 등록
    if (options.server?.auth) {
      imports.push(AuthModule.forRoot(options.server.auth));
    }

    return {
      module: BootstrapModule,
      imports,
      exports: imports,
    };
  }
}
