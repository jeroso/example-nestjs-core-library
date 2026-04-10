import { LoggerService } from '@example-core/logger';
import { Module, DynamicModule, Global, Provider } from '@nestjs/common';

import { PrismaClient } from './generated/prisma-client';
import { DatabaseService } from './services/database.service';
import { DatabaseReaderService } from './services/database-reader.service';
import { DatabaseTransactionService } from './services/database-transaction.service';
import { DatabaseHealthService } from './services/database-health.service';
import { DatabaseModuleOptions } from './interfaces';
import { mergeConnectionOptions } from './constants';
import { getDatabaseWriterUrl, getDatabaseReaderUrl } from './utils/database-url.builder';

const DATABASE_URL_NOT_FOUND_ERROR =
  'Database URL not found. Set DATABASE_URL or EXAMPLE_RDS_WRITER_DB_HOST, EXAMPLE_RDS_DB_USER, EXAMPLE_RDS_DB_PASSWORD';

@Global()
@Module({})
export class DatabaseModule {
  /**
   * URL의 비밀번호 부분을 안전하게 인코딩
   */
  private static encodePassword(url: string): string {
    if (!url) return url;

    try {
      const lastAtIndex = url.lastIndexOf('@');
      if (lastAtIndex === -1) return url;

      const beforeAt = url.substring(0, lastAtIndex);
      const afterAt = url.substring(lastAtIndex + 1);

      const match = beforeAt.match(/^(\w+:\/\/)([^:]+):(.+)$/);
      if (!match) return url;

      const [, protocol, user, password] = match;

      if (/%[0-9A-Fa-f]{2}/.test(password)) {
        return url;
      }

      const encodedPassword = encodeURIComponent(password);
      return `${protocol}${user}:${encodedPassword}@${afterAt}`;
    } catch {
      return url;
    }
  }

  /**
   * 동기 모듈 등록
   * writerUrl/readerUrl 미지정 시 환경변수에서 자동 감지:
   * - DATABASE_URL / DATABASE_READER_URL
   * - 또는 EKS secret: EXAMPLE_RDS_WRITER_DB_HOST, EXAMPLE_RDS_DB_USER, EXAMPLE_RDS_DB_PASSWORD 등
   */
  static forRoot(options: DatabaseModuleOptions = {}): DynamicModule {
    const {
      isGlobal = true,
      enableReader = false,
      writerUrl = getDatabaseWriterUrl(),
      readerUrl = getDatabaseReaderUrl(),
    } = options;

    if (!writerUrl) {
      throw new Error(DATABASE_URL_NOT_FOUND_ERROR);
    }

    // URL 비밀번호 자동 인코딩
    const encodedWriterUrl = this.encodePassword(writerUrl);
    const encodedReaderUrl = readerUrl ? this.encodePassword(readerUrl) : undefined;

    // 기본값과 사용자 설정 병합
    const connectionOptions = mergeConnectionOptions(options.connectionOptions);

    const providers: Provider[] = [
      {
        provide: 'DATABASE_CONNECTION_OPTIONS',
        useValue: connectionOptions,
      },
      // Writer PrismaClient
      {
        provide: 'PRISMA_CLIENT_WRITER',
        useFactory: async () => {
          const client = new PrismaClient({
            datasources: {
              db: { url: encodedWriterUrl },
            },
            log:
              process.env.NODE_ENV === 'development'
                ? [
                    { emit: 'event', level: 'query' },
                    { emit: 'event', level: 'info' },
                    { emit: 'event', level: 'warn' },
                    { emit: 'event', level: 'error' },
                  ]
                : [
                    { emit: 'event', level: 'warn' },
                    { emit: 'event', level: 'error' },
                  ],
          });
          await client.$connect();
          return client;
        },
      },
      // DatabaseService
      {
        provide: DatabaseService,
        useFactory: (logger: LoggerService, prismaClient: PrismaClient) =>
          new DatabaseService(logger, prismaClient),
        inject: [LoggerService, 'PRISMA_CLIENT_WRITER'],
      },
      // DatabaseTransactionService
      {
        provide: DatabaseTransactionService,
        useFactory: (database: DatabaseService, logger: LoggerService) =>
          new DatabaseTransactionService(logger, database),
        inject: [DatabaseService, LoggerService],
      },
    ];

    // Reader 설정
    if (enableReader && encodedReaderUrl) {
      providers.push(
        // Reader PrismaClient
        {
          provide: 'PRISMA_CLIENT_READER',
          useFactory: async () => {
            const client = new PrismaClient({
              datasources: {
                db: { url: encodedReaderUrl },
              },
              log:
                process.env.NODE_ENV === 'development'
                  ? [
                      { emit: 'event', level: 'query' },
                      { emit: 'event', level: 'info' },
                      { emit: 'event', level: 'warn' },
                      { emit: 'event', level: 'error' },
                    ]
                  : [
                      { emit: 'event', level: 'warn' },
                      { emit: 'event', level: 'error' },
                    ],
            });
            await client.$connect();
            return client;
          },
        },
        // DatabaseReaderService
        {
          provide: DatabaseReaderService,
          useFactory: (logger: LoggerService, prismaClient: PrismaClient) =>
            new DatabaseReaderService(logger, prismaClient),
          inject: [LoggerService, 'PRISMA_CLIENT_READER'],
        },
      );
    } else {
      // Reader 비활성화 시 null provider
      providers.push({
        provide: DatabaseReaderService,
        useValue: null,
      });
    }

    // DatabaseHealthService (항상 마지막에 추가)
    providers.push({
      provide: DatabaseHealthService,
      useFactory: (database: DatabaseService, reader?: DatabaseReaderService) =>
        new DatabaseHealthService(database, reader),
      inject: [DatabaseService, { token: DatabaseReaderService, optional: true }],
    });

    return {
      module: DatabaseModule,
      providers,
      exports: providers
        .filter((p) => (p as any).provide !== 'DATABASE_CONNECTION_OPTIONS')
        .map((p) => (p as any).provide || p),
      global: isGlobal,
    };
  }

  /**
   * 비동기 모듈 등록
   */
  static forRootAsync(options: {
    useFactory: (...args: any[]) => Promise<DatabaseModuleOptions> | DatabaseModuleOptions;
    inject?: any[];
    isGlobal?: boolean;
  }): DynamicModule {
    const { useFactory, inject = [], isGlobal = true } = options;

    const asyncProviders: Provider[] = [
      {
        provide: 'DATABASE_MODULE_OPTIONS',
        useFactory,
        inject,
      },
      // Writer PrismaClient
      {
        provide: 'PRISMA_CLIENT_WRITER',
        useFactory: async (moduleOptions: DatabaseModuleOptions) => {
          const writerUrl = moduleOptions.writerUrl || getDatabaseWriterUrl();
          if (!writerUrl) {
            throw new Error(
              'Database URL not found. Set DATABASE_URL or EXAMPLE_RDS_WRITER_DB_HOST, EXAMPLE_RDS_DB_USER, EXAMPLE_RDS_DB_PASSWORD',
            );
          }

          const encodedWriterUrl = DatabaseModule.encodePassword(writerUrl);
          const client = new PrismaClient({
            datasources: {
              db: { url: encodedWriterUrl },
            },
            log:
              process.env.NODE_ENV === 'development'
                ? [
                    { emit: 'event', level: 'query' },
                    { emit: 'event', level: 'info' },
                    { emit: 'event', level: 'warn' },
                    { emit: 'event', level: 'error' },
                  ]
                : [
                    { emit: 'event', level: 'warn' },
                    { emit: 'event', level: 'error' },
                  ],
          });
          await client.$connect();
          return client;
        },
        inject: ['DATABASE_MODULE_OPTIONS'],
      },
      // DatabaseService
      {
        provide: DatabaseService,
        useFactory: (logger: LoggerService, prismaClient: PrismaClient) =>
          new DatabaseService(logger, prismaClient),
        inject: [LoggerService, 'PRISMA_CLIENT_WRITER'],
      },
      // DatabaseTransactionService
      {
        provide: DatabaseTransactionService,
        useFactory: (database: DatabaseService, logger: LoggerService) =>
          new DatabaseTransactionService(logger, database),
        inject: [DatabaseService, LoggerService],
      },
      // Reader PrismaClient (조건부)
      {
        provide: 'PRISMA_CLIENT_READER',
        useFactory: async (moduleOptions: DatabaseModuleOptions) => {
          const { enableReader } = moduleOptions;
          const readerUrl = moduleOptions.readerUrl || getDatabaseReaderUrl();
          if (!enableReader || !readerUrl) {
            return null;
          }

          const encodedReaderUrl = DatabaseModule.encodePassword(readerUrl);
          const client = new PrismaClient({
            datasources: {
              db: { url: encodedReaderUrl },
            },
            log:
              process.env.NODE_ENV === 'development'
                ? [
                    { emit: 'event', level: 'query' },
                    { emit: 'event', level: 'info' },
                    { emit: 'event', level: 'warn' },
                    { emit: 'event', level: 'error' },
                  ]
                : [
                    { emit: 'event', level: 'warn' },
                    { emit: 'event', level: 'error' },
                  ],
          });
          await client.$connect();
          return client;
        },
        inject: ['DATABASE_MODULE_OPTIONS'],
      },
      // DatabaseReaderService
      {
        provide: DatabaseReaderService,
        useFactory: async (logger: LoggerService, prismaClient: PrismaClient | null) => {
          if (!prismaClient) {
            return null;
          }
          return new DatabaseReaderService(logger, prismaClient);
        },
        inject: [LoggerService, 'PRISMA_CLIENT_READER'],
      },
      // DatabaseHealthService
      {
        provide: DatabaseHealthService,
        useFactory: (database: DatabaseService, reader?: DatabaseReaderService) =>
          new DatabaseHealthService(database, reader),
        inject: [DatabaseService, { token: DatabaseReaderService, optional: true }],
      },
    ];

    return {
      module: DatabaseModule,
      providers: asyncProviders,
      exports: asyncProviders
        .filter((p) => (p as any).provide !== 'DATABASE_MODULE_OPTIONS')
        .map((p) => (p as any).provide || p),
      global: isGlobal,
    };
  }
}
