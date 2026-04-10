import { Injectable } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';

import { DatabaseService } from './database.service';

/**
 * Database 트랜잭션 관리 서비스
 */
@Injectable()
export class DatabaseTransactionService {
  constructor(
    private readonly logger: LoggerService,
    private prisma: DatabaseService,
  ) {
    this.logger.setContext('DatabaseTransactionService');
  }

  /**
   * 격리 수준별 트랜잭션 실행
   */
  async executeInTransaction<T>(
    fn: (tx: any) => Promise<T>,
    options?: {
      isolationLevel?: any;
      maxWait?: number;
      timeout?: number;
    },
  ): Promise<T> {
    const prismaClient = this.prisma as any;
    if (!prismaClient.$transaction) {
      throw new Error('Transaction is not supported');
    }
    return prismaClient.$transaction(fn, {
      isolationLevel: options?.isolationLevel || 'ReadCommitted',
      maxWait: options?.maxWait || 2000, // 트랜잭션 대기 최대 시간
      timeout: options?.timeout || 5000, // 트랜잭션 실행 최대 시간
    });
  }

  /**
   * 재시도 로직이 포함된 트랜잭션
   */
  async executeWithRetry<T>(
    fn: (tx: any) => Promise<T>,
    options?: {
      maxRetries?: number;
      retryDelay?: number;
      isolationLevel?: any;
    },
  ): Promise<T> {
    const maxRetries = options?.maxRetries || 3;
    const retryDelay = options?.retryDelay || 1000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await this.executeInTransaction(fn, {
          isolationLevel: options?.isolationLevel,
        });
      } catch (error: any) {
        if (attempt === maxRetries) {
          throw error;
        }

        // 데드락이나 타임아웃 에러인지 확인
        if (this.isRetryableError(error)) {
          this.logger.warn(`Transaction attempt ${attempt} failed, retrying in ${retryDelay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, retryDelay * attempt));
          continue;
        }

        throw error;
      }
    }

    throw new Error('Transaction failed after all retries');
  }

  /**
   * 배치 트랜잭션
   */
  async executeBatch<T>(operations: any[]): Promise<T[]> {
    const prismaClient = this.prisma as any;
    if (!prismaClient.$transaction) {
      throw new Error('Transaction is not supported');
    }
    return prismaClient.$transaction(operations);
  }

  /**
   * Interactive 트랜잭션 (순차적 실행)
   */
  async executeSequential<T>(operations: Array<(tx: any) => Promise<any>>): Promise<T[]> {
    const prismaClient = this.prisma as any;
    if (!prismaClient.$transaction) {
      throw new Error('Transaction is not supported');
    }
    return prismaClient.$transaction(async (tx: any) => {
      const results = [];
      for (const operation of operations) {
        results.push(await operation(tx));
      }
      return results;
    });
  }

  /**
   * 재시도 가능한 에러인지 확인
   */
  private isRetryableError(error: any): boolean {
    const retryableErrors = [
      'P2034', // Transaction failed due to a write conflict or a deadlock
      'P2024', // Timed out fetching a new connection from the pool
    ];

    if (error.code && retryableErrors.includes(error.code)) {
      return true;
    }

    const errorMessage = error.message?.toLowerCase() || '';
    return (
      errorMessage.includes('deadlock') ||
      errorMessage.includes('lock wait timeout') ||
      errorMessage.includes('connection timeout')
    );
  }
}
