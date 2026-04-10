import { ExampleBootstrap } from '@example-core/server';

import { AppModule } from './app.module';

async function bootstrap() {
  const app = await ExampleBootstrap.create(AppModule, {
    server: {
      port: process.env.PORT || 3000,
      validation: {
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      },
      swagger: {
        enabled: process.env.NODE_ENV !== 'production',
        title: 'Example API',
        description: 'Example NestJS Core 패키지 사용 예제',
        version: '1.0',
        path: 'api',
        customSiteTitle: 'Example NestJS Core Example',
      },
      cors: {
        origin: process.env.CORS_ORIGINS?.split(','),
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-API-KEY'],
        maxAge: 86400,
      },
      helmet: {
        enabled: true,
        mode: 'api',
      },
      security: {
        apiKey: {
          header: 'X-API-KEY',
          apiKeys: process.env.API_KEYS?.split(','),
        },
        crypto: {
          algorithm: 'aes-256-gcm',
          secretKey: process.env.ENCRYPTION_KEY,
        },
      },
      auth: {
        keycloak: {
          enabled: true,
        },
        roleHierarchy: {
          roles: ['admin', 'manager', 'staff', 'user'],
        },
      },
    },
  });

  await ExampleBootstrap.listen(app);
}

bootstrap().catch((err) => {
  console.error('서버 시작 오류:', err);
  process.exit(1);
});
