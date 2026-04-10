import { Injectable, Inject, Scope, Optional, OnModuleDestroy } from '@nestjs/common';
import * as P from 'pino';
import SonicBoom from 'sonic-boom';

import { LOGGER_MODULE_OPTIONS, DEFAULT_SANITIZE_KEYS } from './constants';
import { CorrelationService } from './correlation.service';
import { LoggerModuleOptions, LogContext } from './interfaces';

import type { Logger as PinoLogger } from 'pino';

const pino = (P as any).pino || (P as any).default || P;

@Injectable({ scope: Scope.DEFAULT })
export class LoggerService implements OnModuleDestroy {
  private static sharedLogger: PinoLogger;
  private static flushTimer?: NodeJS.Timeout;
  private static destination?: SonicBoom;

  private readonly logger: PinoLogger;
  private sanitizeKeys: string[];
  private context?: string;

  constructor(
    @Inject(LOGGER_MODULE_OPTIONS) private readonly options: LoggerModuleOptions,
    @Optional() private readonly correlationService?: CorrelationService,
  ) {
    // 이미 생성된 logger가 있으면 재사용
    if (LoggerService.sharedLogger) {
      this.logger = LoggerService.sharedLogger;
      this.sanitizeKeys = options.sanitizeKeys || DEFAULT_SANITIZE_KEYS;
      return;
    }

    // 버퍼링 설정
    const bufferEnabled = options.buffer?.enabled ?? false;

    // prettyPrint는 버퍼링이 비활성화일 때 자동 활성화
    const shouldPrettyPrint = !bufferEnabled;

    const pinoOptions: any = {
      level: options.level || 'info',
      formatters: {
        level: (label: string) => {
          return { level: label };
        },
      },
      timestamp: () => `,"time":"${new Date().toISOString()}"`,
      base: {
        environment: process.env.NODE_ENV || 'development',
        service: process.env.SERVICE_NAME || 'nestjs-app',
      },
    };

    // SonicBoom을 사용한 버퍼링 (prettyPrint와 함께 사용 불가)
    if (bufferEnabled && !shouldPrettyPrint) {
      LoggerService.destination = new SonicBoom({
        dest: 1, // stdout
        sync: false, // 비동기 모드 (단일 destination이므로 순서 보장됨)
        minLength: options.buffer?.minLength || 4096, // 기본 4KB
      });

      LoggerService.sharedLogger = pino(pinoOptions, LoggerService.destination);

      // 자동 플러시 설정
      if (options.buffer?.flushInterval) {
        LoggerService.flushTimer = setInterval(() => {
          // flush()는 버퍼에 데이터가 있을 때만 실제로 작동함
          LoggerService.destination?.flush();
        }, options.buffer.flushInterval);
      }

      // 프로세스 종료 시 버퍼 플러시
      process.on('beforeExit', () => {
        if (LoggerService.flushTimer) {
          clearInterval(LoggerService.flushTimer);
        }
        LoggerService.destination?.flushSync();
      });

      ['SIGINT', 'SIGTERM', 'SIGQUIT'].forEach((signal) => {
        process.once(signal, () => {
          if (LoggerService.flushTimer) {
            clearInterval(LoggerService.flushTimer);
          }
          LoggerService.destination?.flushSync();
          process.exit(0);
        });
      });
    } else if (shouldPrettyPrint) {
      // prettyPrint 사용 시 (shared logger이므로 순서 보장됨)
      pinoOptions.transport = {
        target: 'pino-pretty',
        options: {
          colorize: true,
          levelFirst: true,
          translateTime: 'yyyy-mm-dd HH:MM:ss',
        },
      };
      LoggerService.sharedLogger = pino(pinoOptions);
    } else {
      // 기본 설정
      LoggerService.sharedLogger = pino(pinoOptions);
    }

    this.logger = LoggerService.sharedLogger;
    this.sanitizeKeys = options.sanitizeKeys || DEFAULT_SANITIZE_KEYS;
  }

  onModuleDestroy(): void {
    if (LoggerService.flushTimer) {
      clearInterval(LoggerService.flushTimer);
      LoggerService.flushTimer = undefined;
    }
    LoggerService.destination?.flushSync();
  }

  setContext(context: string): void {
    this.context = context;
  }

  getSanitizeKeys(): string[] {
    return this.sanitizeKeys;
  }

  trace(message: string, context?: LogContext | string): void {
    const logData = this.formatLogData(message, context, 'trace');
    this.logger.trace(logData, message);
  }

  debug(message: string, context?: LogContext | string): void {
    const logData = this.formatLogData(message, context, 'debug');
    this.logger.debug(logData, message);
  }

  info(message: string, context?: LogContext | string): void {
    const logData = this.formatLogData(message, context, 'info');
    this.logger.info(logData, message);
  }

  warn(message: string | Record<string, any>, context?: LogContext | string): void {
    if (typeof message === 'object') {
      // 객체가 전달된 경우: Pino 스타일 (객체 데이터만 로깅)
      this.logger.warn(message);
    } else {
      // 문자열 메시지 + 컨텍스트
      const logData = this.formatLogData(message, context, 'warn');
      this.logger.warn(logData, message);
    }
  }

  error(
    message: string | Record<string, any>,
    context?: LogContext | string | Error,
    trace?: string,
  ): void {
    if (typeof message === 'object') {
      // 객체가 전달된 경우: Pino 스타일 (객체 데이터만 로깅)
      this.logger.error(message);
    } else if (context instanceof Error) {
      const correlationContext = this.correlationService?.getContext();
      const errorData = {
        ...(correlationContext && {
          correlationId: correlationContext.correlationId,
          requestId: correlationContext.requestId,
        }),
        context: this.context,
        error: {
          message: context.message,
          stack: context.stack,
          name: context.name,
        },
        trace,
      };
      this.logger.error(errorData, message);
    } else {
      const logData = this.formatLogData(message, context, 'error');
      if (trace) {
        logData.trace = trace;
      }
      this.logger.error(logData, message);
    }
  }

  private formatLogData(
    message: string,
    context?: LogContext | string,
    level?: string,
  ): Record<string, any> {
    const correlationContext = this.correlationService?.getContext();
    const baseData: Record<string, any> = {};

    // 호출 스택에서 파일명과 라인 번호 추출
    const stack = new Error().stack;
    if (stack) {
      // 스택의 4번째 라인이 실제 호출 위치 (0: Error, 1: formatLogData, 2: log method, 3: actual caller)
      const stackLines = stack.split('\n');
      if (stackLines[3]) {
        const match = stackLines[3].match(/\((.*):(\d+):(\d+)\)/);
        if (match) {
          const fullPath = match[1];
          // 파일명만 추출 (전체 경로에서 마지막 부분)
          const fileName = fullPath.split('/').pop()?.replace('.js', '.ts');
          if (fileName) {
            baseData.file = `${fileName}:${match[2]}`;
          }
        }
      }
    }

    // correlation 정보 추가
    if (correlationContext) {
      baseData.correlationId = correlationContext.correlationId;
      baseData.requestId = correlationContext.requestId;
    }

    // context 처리
    if (typeof context === 'string') {
      baseData.context = context;
    } else if (typeof context === 'object' && context !== null) {
      const sanitized = this.sanitizeObject(context);
      Object.assign(baseData, sanitized);
    } else if (this.context) {
      baseData.context = this.context;
    }

    if (level) {
      baseData.level = level;
    }

    return baseData;
  }

  private sanitizeObject(obj: Record<string, any>): Record<string, any> {
    const sanitized: Record<string, any> = {};

    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const lowerKey = key.toLowerCase();
        const shouldSanitize = this.sanitizeKeys.some((sanitizeKey) =>
          lowerKey.includes(sanitizeKey.toLowerCase()),
        );

        if (shouldSanitize) {
          sanitized[key] = '[REDACTED]';
        } else if (
          typeof obj[key] === 'object' &&
          obj[key] !== null &&
          !(obj[key] instanceof Date)
        ) {
          sanitized[key] = this.sanitizeObject(obj[key]);
        } else {
          sanitized[key] = obj[key];
        }
      }
    }

    return sanitized;
  }
}
