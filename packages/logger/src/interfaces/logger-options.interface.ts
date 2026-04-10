export type PinoLogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';

export interface BufferOptions {
  enabled?: boolean;
  minLength?: number; // 최소 버퍼 크기 (바이트)
  flushInterval?: number; // 자동 플러시 간격 (밀리초)
}

export interface LoggerModuleOptions {
  level?: PinoLogLevel;
  correlationIdHeader?: string;
  requestIdHeader?: string;
  sanitizeKeys?: string[];
  buffer?: BufferOptions;
}

export interface LogContext {
  correlationId?: string;
  userId?: string;
  requestId?: string;
  method?: string;
  url?: string;
  ip?: string;
  userAgent?: string;
  [key: string]: any;
}
