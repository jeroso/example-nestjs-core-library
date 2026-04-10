import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  Logger,
  ValidationPipe,
  BadRequestException,
  INestApplication,
  LogLevel,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Reflector } from '@nestjs/core';
import { Module } from '@nestjs/common';
import helmet from 'helmet';

import { BootstrapOptions, ServerConfig } from './bootstrap.interface';
import {
  CorsMiddleware,
  DevCorsMiddleware,
  ProdCorsMiddleware,
  ApiCorsMiddleware,
} from '../security/middleware/cors.middleware';
import { KeycloakAuthGuard } from '../auth/guards/keycloak-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { GlobalRateLimitGuard } from '../security/guards/global-rate-limit.guard';
import { AuthModule } from '../auth/auth.module';
import { ExceptionModule } from '../exception/exception.module';

export class ExampleBootstrap {
  private static readonly logger = new Logger('ExampleBootstrap');
  private static config: ServerConfig = {};

  /**
   * NestJS 애플리케이션 부트스트랩
   */
  static async create(module: any, options: BootstrapOptions = {}): Promise<INestApplication> {
    const serverConfig: ServerConfig = {
      port: 3000,
      ...options.server,
    };

    // 설정 저장
    this.config = serverConfig;

    // 로그 레벨 설정
    const logLevels = serverConfig.logLevels || this.getDefaultLogLevels();

    // Auth 모듈을 동적으로 import하기 위한 래퍼 모듈 생성
    const DynamicBootstrapModule = await this.createDynamicModule(module, serverConfig);

    // 애플리케이션 생성
    const app = await NestFactory.create(DynamicBootstrapModule, { logger: logLevels });

    // Helmet 설정 (가장 먼저)
    if (serverConfig.helmet?.enabled !== false) {
      const mode =
        (serverConfig.helmet?.mode as string | undefined) ||
        (process.env.NODE_ENV === 'development' ? 'dev' : 'api');

      if (mode === 'dev') {
        app.use(
          helmet({
            contentSecurityPolicy: {
              directives: {
                defaultSrc: [`'self'`],
                styleSrc: [`'self'`, `'unsafe-inline'`],
                imgSrc: [`'self'`, 'data:', 'validator.swagger.io'],
                scriptSrc: [`'self'`, 'https:', `'unsafe-inline'`],
                connectSrc: [`'self'`, process.env.KEYCLOAK_SERVER_URL || '*'],
              },
            },
            crossOriginEmbedderPolicy: false,
            hidePoweredBy: true,
          }),
        );
      } else if (mode === 'api') {
        app.use(
          helmet({
            contentSecurityPolicy: {
              directives: {
                defaultSrc: [`'self'`],
                styleSrc: [`'self'`, `'unsafe-inline'`],
                imgSrc: [`'self'`, 'data:', 'validator.swagger.io'],
                scriptSrc: [`'self'`, 'https:', `'unsafe-inline'`],
                connectSrc: [`'self'`, process.env.KEYCLOAK_SERVER_URL || '*'],
              },
            },
            crossOriginEmbedderPolicy: false,
            crossOriginOpenerPolicy: false,
            crossOriginResourcePolicy: { policy: 'cross-origin' },
            dnsPrefetchControl: true,
            frameguard: false,
            hidePoweredBy: true,
            hsts: {
              maxAge: 31536000,
              includeSubDomains: true,
              preload: true,
            },
            ieNoOpen: true,
            noSniff: true,
            originAgentCluster: true,
            permittedCrossDomainPolicies: false,
            referrerPolicy: { policy: 'no-referrer' },
            xssFilter: false,
          }),
        );
      }

      this.logger.log(`Helmet 설정 완료: ${mode}`);
    }

    // CORS 설정
    if (serverConfig.cors) {
      this.setupCors(app, serverConfig.cors);
    }

    // 글로벌 프리픽스 설정
    if (serverConfig.globalPrefix) {
      app.setGlobalPrefix(serverConfig.globalPrefix);
    }

    // Validation 파이프 설정
    if (serverConfig.validation !== undefined) {
      this.setupValidation(app, serverConfig.validation);
    }

    // Swagger 설정
    if (serverConfig.swagger?.enabled !== false) {
      this.setupSwagger(app, serverConfig.swagger);
    }

    // Global Guards 설정
    this.setupGlobalGuards(app);

    // Graceful shutdown 설정
    app.enableShutdownHooks();

    return app;
  }

  /**
   * 서버 시작
   */
  static async listen(app: INestApplication): Promise<void> {
    const port = this.config.port || process.env.PORT || 3000;

    try {
      await app.listen(port);
      this.logger.log(`애플리케이션이 실행 중입니다: http://localhost:${port}`);

      if (this.config.swagger?.enabled !== false) {
        const swaggerPath = this.config.swagger?.path || 'api';
        this.logger.log(`Swagger 문서: http://localhost:${port}/${swaggerPath}`);
      }
    } catch (error) {
      this.logger.error('서버 시작 오류:', error);
      process.exit(1);
    }
  }

  /**
   * 부트스트랩 헬퍼 함수 (create + listen)
   */
  static async bootstrap(module: any, options: BootstrapOptions = {}): Promise<INestApplication> {
    const app = await this.create(module, options);
    await this.listen(app);
    return app;
  }

  /**
   * 기본 로그 레벨 반환
   */
  private static getDefaultLogLevels(): LogLevel[] {
    return process.env.NODE_ENV === 'production'
      ? ['error', 'warn', 'log']
      : ['error', 'warn', 'log', 'debug', 'verbose'];
  }

  /**
   * Validation 파이프 설정
   */
  private static setupValidation(app: INestApplication, validationConfig: any = {}): void {
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: validationConfig.whitelist !== false,
        transform: validationConfig.transform !== false,
        forbidNonWhitelisted: validationConfig.forbidNonWhitelisted !== false,
        enableDebugMessages: validationConfig.enableDebugMessages,
        disableErrorMessages: validationConfig.disableErrorMessages,
        exceptionFactory: (errors) => {
          const messages = errors
            .map((error) => {
              const constraints = error.constraints || {};
              return Object.values(constraints);
            })
            .flat();

          const exception = new BadRequestException(messages);
          delete exception.stack;
          return exception;
        },
      }),
    );
  }

  /**
   * Swagger 설정
   */
  private static setupSwagger(app: INestApplication, swaggerConfig: any = {}): void {
    const builder = new DocumentBuilder()
      .setTitle(swaggerConfig.title || 'API Documentation')
      .setDescription(swaggerConfig.description || 'API 문서')
      .setVersion(swaggerConfig.version || '1.0');

    // OAuth2 기본값 설정
    const oauth2Config = {
      enabled: true,
      authorizationUrl: `${process.env.KEYCLOAK_SERVER_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/auth`,
      tokenUrl: `${process.env.KEYCLOAK_SERVER_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
      clientId: process.env.KEYCLOAK_CLIENT_ID,
      scopes: {
        openid: 'OpenID Connect',
        email: 'Email address',
        profile: 'User profile',
      },
      ...swaggerConfig.oauth2,
    };

    // OAuth2 설정
    if (oauth2Config.enabled !== false && oauth2Config.authorizationUrl) {
      builder.addOAuth2(
        {
          type: 'oauth2',
          flows: {
            authorizationCode: {
              authorizationUrl: oauth2Config.authorizationUrl,
              tokenUrl: oauth2Config.tokenUrl,
              scopes: oauth2Config.scopes,
            },
          },
        },
        'oauth2',
      );
    }

    const document = SwaggerModule.createDocument(
      app,
      builder.build(),
      swaggerConfig.documentOptions,
    );

    // OAuth2 보안 요구사항 추가
    if (oauth2Config.enabled !== false && oauth2Config.authorizationUrl) {
      document.security = [{ oauth2: [] }];
    }

    const swaggerPath = swaggerConfig.path || 'api';
    const appUrl =
      process.env.APP_URL || `http://localhost:${this.config.port || process.env.PORT || 3000}`;

    SwaggerModule.setup(swaggerPath, app, document, {
      customSiteTitle: swaggerConfig.customSiteTitle || 'API Documentation',
      swaggerOptions: {
        persistAuthorization: true,
        initOAuth: oauth2Config.clientId
          ? {
              clientId: oauth2Config.clientId,
              scopes: Object.keys(oauth2Config.scopes || {}),
              additionalQueryStringParams: {
                prompt: 'login',
              },
            }
          : undefined,
        oauth2RedirectUrl: oauth2Config.clientId
          ? `${appUrl}/${swaggerPath}/oauth2-redirect.html`
          : undefined,
      },
    });
  }

  /**
   * CORS 설정
   */
  private static setupCors(app: INestApplication, corsConfig: any): void {
    let corsMiddleware;

    if (corsConfig.mode === 'dev') {
      corsMiddleware = new DevCorsMiddleware();
    } else if (corsConfig.mode === 'prod') {
      corsMiddleware = new ProdCorsMiddleware();
    } else if (corsConfig.mode === 'api') {
      corsMiddleware = new ApiCorsMiddleware();
    } else {
      corsMiddleware = new CorsMiddleware(corsConfig);
    }

    app.use((req: any, res: any, next: any) => corsMiddleware.use(req, res, next));
  }

  /**
   * Global Guards 설정
   */
  private static setupGlobalGuards(app: INestApplication): void {
    const reflector = app.get(Reflector);

    // Auth Guard
    app.useGlobalGuards(new KeycloakAuthGuard(reflector));

    // Roles Guard
    const authOptions = {
      roleHierarchy: this.config.auth?.roleHierarchy || { roles: ['admin', 'manager', 'user'] },
    };
    app.useGlobalGuards(new RolesGuard(reflector, authOptions));

    // Rate Limit Guard
    app.useGlobalGuards(new GlobalRateLimitGuard(reflector));
  }

  /**
   * 동적 모듈 생성
   */
  private static async createDynamicModule(appModule: any, config: ServerConfig): Promise<any> {
    const imports: any[] = [appModule, ExceptionModule.forRoot()];

    // Auth 설정이 있으면 AuthModule 추가
    if (config.auth) {
      imports.push(AuthModule.forRoot(config.auth));
    }

    @Module({
      imports,
    })
    class DynamicAppModule {}

    return DynamicAppModule;
  }
}
