import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';

import { PrismaClientInterface } from '../interfaces/prisma.interface';

/**
 * Database Writer Service (메인 데이터베이스)
 * PrismaClient 인스턴스를 직접 받아서 사용
 */
@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  constructor(
    protected readonly logger: LoggerService,
    private readonly prismaClient: PrismaClientInterface,
  ) {
    this.logger.setContext('DatabaseService');
    if (!prismaClient) {
      throw new Error('PrismaClient instance must be provided to DatabaseService');
    }
  }

  async onModuleInit() {
    // Prisma 로그 이벤트를 NestJS Logger로 전달
    if (this.prismaClient.$on) {
      if (process.env.NODE_ENV === 'development') {
        this.prismaClient.$on('query' as never, (e: any) => {
          this.logger.info(`Query: ${e.query} - Duration: ${e.duration}ms`);
        });
      }

      this.prismaClient.$on('info' as never, (e: any) => {
        this.logger.info(e.message);
      });

      this.prismaClient.$on('warn' as never, (e: any) => {
        this.logger.warn(e.message);
      });

      this.prismaClient.$on('error' as never, (e: any) => {
        this.logger.error(e.message);
      });
    }

    // 슬로우 쿼리 로깅 미들웨어
    if (this.prismaClient.$use) {
      this.prismaClient.$use(async (params: any, next: (params: any) => Promise<any>) => {
        const before = Date.now();
        const result = await next(params);
        const after = Date.now();

        // 슬로우 쿼리 로깅
        if (process.env.NODE_ENV === 'development' && after - before > 1000) {
          this.logger.warn(`Slow query (${after - before}ms): ${params.model}.${params.action}`);
        }

        return result;
      });
    }

    await this.prismaClient.$connect();
    this.logger.info('Database connected (Writer)');
  }

  async onModuleDestroy() {
    await this.prismaClient.$disconnect();
    this.logger.info('Database disconnected (Writer)');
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
