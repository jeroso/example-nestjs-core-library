import { Injectable, OnModuleInit } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';

/**
 * Database Wrapper Service
 * PrismaClient를 래핑하여 NestJS와 통합
 */
@Injectable()
export class DatabaseWrapperService implements OnModuleInit {
  private client: any;

  constructor(protected readonly logger: LoggerService) {
    this.logger.setContext('DatabaseWrapperService');
  }

  /**
   * PrismaClient 인스턴스 설정
   */
  setClient(client: any): void {
    this.client = client;
    // 모든 PrismaClient의 속성을 이 객체에 복사
    Object.keys(client).forEach((key) => {
      if (!(key in this)) {
        (this as any)[key] = client[key];
      }
    });
  }

  async onModuleInit() {
    if (this.client) {
      await this.client.$connect();
      this.logger.info('Database connected');
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.$disconnect();
      this.logger.info('Database disconnected');
    }
  }

  /**
   * 헬스 체크
   */
  async checkHealth(): Promise<boolean> {
    try {
      await this.client.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  // Prisma 메서드들을 명시적으로 노출
  async $connect() {
    return this.client?.$connect();
  }

  async $disconnect() {
    return this.client?.$disconnect();
  }

  $on(event: any, callback: any) {
    return this.client?.$on(event, callback);
  }

  $use(middleware: any) {
    return this.client?.$use(middleware);
  }

  async $queryRaw(...args: any[]) {
    return this.client?.$queryRaw(...args);
  }

  async $transaction(fn: any, options?: any) {
    return this.client?.$transaction(fn, options);
  }
}
