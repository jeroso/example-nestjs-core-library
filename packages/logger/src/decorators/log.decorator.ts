import { Inject } from '@nestjs/common';

import { LoggerService } from '../logger.service';

export function Log(level: 'debug' | 'info' | 'warn' | 'error' = 'info') {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (this: any, ...args: any[]) {
      const logger = this.logger || this._logger;

      if (!logger || !(logger instanceof LoggerService)) {
        return originalMethod.apply(this, args);
      }

      const className = target.constructor.name;
      const methodName = propertyKey;
      const startTime = Date.now();

      try {
        logger[level](`${className}.${methodName} 시작`, {
          args: args.length > 0 ? args : undefined,
        });

        const result = await originalMethod.apply(this, args);

        const duration = Date.now() - startTime;
        logger[level](`${className}.${methodName} 완료`, {
          duration,
          result: result !== undefined ? result : undefined,
        });

        return result;
      } catch (error) {
        const duration = Date.now() - startTime;
        logger.error(`${className}.${methodName} 실패`, {
          duration,
          error:
            error instanceof Error
              ? {
                  message: error.message,
                  stack: error.stack,
                  name: error.name,
                }
              : error,
        });
        throw error;
      }
    };

    return descriptor;
  };
}

export const InjectLogger = () => Inject(LoggerService);
