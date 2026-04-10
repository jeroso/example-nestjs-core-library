import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';

import { PrismaClientInterface } from '../interfaces/prisma.interface';

/**
 * Database Reader Service (읽기 전용 복제본)
 * Aurora 읽기 복제본 연결용
 */
@Injectable()
export class DatabaseReaderService implements OnModuleInit, OnModuleDestroy {
  constructor(
    protected readonly logger: LoggerService,
    private readonly prismaClient: PrismaClientInterface,
  ) {
    this.logger.setContext('DatabaseReaderService');
    if (!prismaClient) {
      throw new Error('PrismaClient instance must be provided to DatabaseReaderService');
    }
  }

  async onModuleInit() {
    // Prisma 로그 이벤트를 NestJS Logger로 전달
    if (this.prismaClient.$on) {
      if (process.env.NODE_ENV === 'development') {
        this.prismaClient.$on('query' as never, (e: any) => {
          this.logger.info(`[Reader] Query: ${e.query} - Duration: ${e.duration}ms`);
        });
      }

      this.prismaClient.$on('info' as never, (e: any) => {
        this.logger.info(`[Reader] ${e.message}`);
      });

      this.prismaClient.$on('warn' as never, (e: any) => {
        this.logger.warn(`[Reader] ${e.message}`);
      });

      this.prismaClient.$on('error' as never, (e: any) => {
        this.logger.error(`[Reader] ${e.message}`);
      });
    }

    // 읽기 전용 검증 미들웨어
    if (this.prismaClient.$use) {
      this.prismaClient.$use(async (params: any, next: (params: any) => Promise<any>) => {
        // 쓰기 작업 차단
        const writeActions = [
          'create',
          'update',
          'delete',
          'createMany',
          'updateMany',
          'deleteMany',
          'upsert',
        ];
        if (writeActions.includes(params.action)) {
          throw new Error(`Write operation '${params.action}' not allowed on reader instance`);
        }

        const before = Date.now();
        const result = await next(params);
        const after = Date.now();

        // 슬로우 쿼리 로깅
        if (process.env.NODE_ENV === 'development' && after - before > 1000) {
          this.logger.warn(
            `[Reader] Slow query (${after - before}ms): ${params.model}.${params.action}`,
          );
        }

        return result;
      });
    }

    await this.prismaClient.$connect();
    this.logger.info('Database connected (Reader)');
  }

  async onModuleDestroy() {
    await this.prismaClient.$disconnect();
    this.logger.info('Database disconnected (Reader)');
  }

  /**
   * 헬스 체크
   */
  async checkHealth(): Promise<boolean> {
    try {
      if (this.prismaClient.$queryRaw) {
        await this.prismaClient.$queryRaw`SELECT 1`;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * PrismaClient 인스턴스 반환
   */
  getClient(): PrismaClientInterface {
    return this.prismaClient;
  }
}
