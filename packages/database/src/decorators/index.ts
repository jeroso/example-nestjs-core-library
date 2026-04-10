import { createParamDecorator, ExecutionContext } from '@nestjs/common';

import { DatabaseService } from '../services/database.service';
import { DatabaseReaderService } from '../services/database-reader.service';

/**
 * Writer Database 인스턴스 주입 데코레이터
 */
export const InjectDatabase = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.database || ctx.switchToHttp().getRequest().app.get(DatabaseService);
});

/**
 * Reader Database 인스턴스 주입 데코레이터
 */
export const InjectDatabaseReader = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.databaseReader || ctx.switchToHttp().getRequest().app.get(DatabaseReaderService);
});

/**
 * 트랜잭션 데코레이터 (메서드 데코레이터)
 */
export function Transaction(options?: {
  isolationLevel?: 'ReadUncommitted' | 'ReadCommitted' | 'RepeatableRead' | 'Serializable';
  maxRetries?: number;
  retryDelay?: number;
}): MethodDecorator {
  return (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor => {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const database: DatabaseService = (this as any).database || (this as any).databaseService;

      if (!database) {
        throw new Error('DatabaseService not found. Inject it in the constructor.');
      }

      const maxRetries = options?.maxRetries || 3;
      const retryDelay = options?.retryDelay || 1000;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const db = database as any;
          if (!db.$transaction) {
            throw new Error('Transaction is not supported');
          }

          return await db.$transaction(
            async (tx: any) => {
              // 트랜잭션 컨텍스트를 메서드에 전달
              return originalMethod.apply(this, [...args, tx]);
            },
            {
              isolationLevel: options?.isolationLevel,
            },
          );
        } catch (error) {
          if (attempt === maxRetries) {
            throw error;
          }

          // 재시도 가능한 에러인지 확인
          const err = error as any;
          const errorMessage = err.message?.toLowerCase() || '';
          if (
            errorMessage.includes('deadlock') ||
            errorMessage.includes('lock wait timeout') ||
            err.code === 'P2034'
          ) {
            await new Promise((resolve) => setTimeout(resolve, retryDelay * attempt));
            continue;
          }

          throw error;
        }
      }
    };

    return descriptor;
  };
}
