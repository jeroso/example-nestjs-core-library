import { DynamicModule, Global, Module, Provider } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PassportModule } from '@nestjs/passport';

import { AUTH_MODULE_OPTIONS } from './constants';
import { CognitoAuthController } from './controllers/cognito-auth.controller';
import { KeycloakAuthController } from './controllers/keycloak-auth.controller';
import { UserSyncController } from './controllers/user-sync.controller';
import { CognitoAuthGuard } from './guards/cognito-auth.guard';
import { KeycloakAuthGuard } from './guards/keycloak-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import {
  AuthModuleAsyncOptions,
  AuthModuleOptions,
  AuthModuleOptionsFactory,
} from './interfaces/auth.interface';
import { AuthService } from './services/auth.service';
import { CognitoService } from './services/cognito.service';
import { KeycloakService } from './services/keycloak.service';
import { TokenService } from './services/token.service';
import { CognitoStrategy } from './strategies/cognito.strategy';
import { KeycloakStrategy } from './strategies/keycloak.strategy';

@Global()
@Module({})
export class AuthModule {
  static forRoot(options: AuthModuleOptions): DynamicModule {
    // 환경 변수에서 Keycloak 설정 읽기
    const keycloakEnabled = options.keycloak?.enabled ?? false;
    const keycloakConfig = keycloakEnabled
      ? {
          ...options.keycloak,
          serverUrl: process.env.KEYCLOAK_SERVER_URL!,
          realm: process.env.KEYCLOAK_REALM!,
          clientId: process.env.KEYCLOAK_CLIENT_ID!,
          clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
        }
      : undefined;

    // 환경 변수에서 Cognito 설정 읽기
    const cognitoEnabled = options.cognito?.enabled ?? false;
    const cognitoConfig = cognitoEnabled
      ? {
          ...options.cognito,
          region: process.env.COGNITO_REGION!,
          userPoolId: process.env.COGNITO_USER_POOL_ID!,
          clientId: process.env.COGNITO_CLIENT_ID!,
          clientSecret: process.env.COGNITO_CLIENT_SECRET,
        }
      : undefined;

    const authOptions = {
      ...options,
      keycloak: keycloakConfig,
      cognito: cognitoConfig,
    };

    const controllers = this.createControllers(authOptions);
    const providers = this.createProviders(authOptions);
    const moduleExports = this.createExports(authOptions);

    return {
      module: AuthModule,
      imports: [
        PassportModule.register({ defaultStrategy: keycloakEnabled ? 'keycloak' : 'cognito' }),
      ],
      controllers,
      providers,
      exports: moduleExports,
    };
  }

  static forRootAsync(options: AuthModuleAsyncOptions): DynamicModule {
    const providers = this.createAsyncProviders(options);

    return {
      module: AuthModule,
      imports: [
        PassportModule.register({ defaultStrategy: 'keycloak' }),
        ...(options.imports || []),
      ],
      controllers: [],
      providers: [
        ...providers,
        Reflector,
        AuthService,
        TokenService,
        KeycloakStrategy,
        KeycloakService,
        KeycloakAuthGuard,
        CognitoStrategy,
        CognitoService,
        CognitoAuthGuard,
        RolesGuard,
      ],
      exports: [
        AUTH_MODULE_OPTIONS,
        PassportModule,
        Reflector,
        AuthService,
        TokenService,
        KeycloakStrategy,
        KeycloakService,
        KeycloakAuthGuard,
        CognitoStrategy,
        CognitoService,
        CognitoAuthGuard,
        RolesGuard,
      ],
    };
  }

  private static createAsyncProviders(options: AuthModuleAsyncOptions): Provider[] {
    const providers: Provider[] = [];

    if (options.useFactory) {
      providers.push({
        provide: AUTH_MODULE_OPTIONS,
        useFactory: options.useFactory,
        inject: options.inject || [],
      });
    } else if (options.useClass) {
      providers.push(
        {
          provide: AUTH_MODULE_OPTIONS,
          useFactory: async (optionsFactory: AuthModuleOptionsFactory) =>
            await optionsFactory.createAuthOptions(),
          inject: [options.useClass],
        },
        {
          provide: options.useClass,
          useClass: options.useClass,
        },
      );
    } else if (options.useExisting) {
      providers.push({
        provide: AUTH_MODULE_OPTIONS,
        useFactory: async (optionsFactory: AuthModuleOptionsFactory) =>
          await optionsFactory.createAuthOptions(),
        inject: [options.useExisting],
      });
    }

    return providers;
  }

  private static createControllers(options: AuthModuleOptions): any[] {
    const controllers: any[] = [];

    // UserSyncController는 항상 등록 (Keycloak 사용자 관리용)
    controllers.push(UserSyncController);

    // Keycloak이 활성화되면 컨트롤러 등록
    if (options.keycloak?.enabled) {
      controllers.push(KeycloakAuthController);
    }

    // Cognito가 활성화되면 컨트롤러 등록
    if (options.cognito?.enabled) {
      controllers.push(CognitoAuthController);
    }

    return controllers;
  }

  private static createProviders(options: AuthModuleOptions): Provider[] {
    const providers: Provider[] = [
      {
        provide: AUTH_MODULE_OPTIONS,
        useValue: options,
      },
      Reflector,
      AuthService,
      TokenService,
      RolesGuard,
    ];

    // Keycloak 관련 provider들은 keycloak이 활성화될 때만 추가
    if (options.keycloak?.enabled) {
      providers.push(KeycloakStrategy, KeycloakService, KeycloakAuthGuard);
    }

    // Cognito 관련 provider들은 cognito가 활성화될 때만 추가
    if (options.cognito?.enabled) {
      providers.push(CognitoStrategy, CognitoService, CognitoAuthGuard);
    }

    return providers;
  }

  private static createExports(options: AuthModuleOptions): any[] {
    const moduleExports: any[] = [
      AUTH_MODULE_OPTIONS,
      PassportModule,
      Reflector,
      AuthService,
      TokenService,
      RolesGuard,
    ];

    // Keycloak 관련 export들은 keycloak이 활성화될 때만 추가
    if (options.keycloak?.enabled) {
      moduleExports.push(KeycloakStrategy, KeycloakService, KeycloakAuthGuard);
    }

    // Cognito 관련 export들은 cognito가 활성화될 때만 추가
    if (options.cognito?.enabled) {
      moduleExports.push(CognitoStrategy, CognitoService, CognitoAuthGuard);
    }

    return moduleExports;
  }
}
