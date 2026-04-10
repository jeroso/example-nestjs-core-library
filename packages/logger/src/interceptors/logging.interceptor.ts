import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';

import { CORRELATION_ID_HEADER, REQUEST_ID_HEADER } from '../constants';
import { CorrelationService } from '../correlation.service';
import { LoggerService } from '../logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly correlationService: CorrelationService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext('LoggingInterceptor');
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    const correlationId = request.headers[CORRELATION_ID_HEADER] || uuidv4();
    const requestId = request.headers[REQUEST_ID_HEADER] || uuidv4();

    request.correlationId = correlationId;
    request.requestId = requestId;

    response.setHeader(CORRELATION_ID_HEADER, correlationId);
    response.setHeader(REQUEST_ID_HEADER, requestId);

    const startTime = Date.now();
    const { method, url, ip, headers } = request;
    const userAgent = headers['user-agent'] || '';

    // AsyncLocalStorage에 context 저장하여 모든 로그에 자동 포함
    return this.correlationService.run({ correlationId, requestId }, () => {
      this.logger.trace('요청 시작', {
        correlationId,
        requestId,
        method,
        url,
        ip: ip || request.connection?.remoteAddress,
        userAgent,
        body: this.sanitizeBody(request.body),
        query: request.query,
        params: request.params,
      });

      return next.handle().pipe(
        tap((data) => {
          const duration = Date.now() - startTime;
          const statusCode = response.statusCode;

          this.logger.trace('요청 완료', {
            correlationId,
            requestId,
            method,
            url,
            statusCode,
            duration,
            responseData: this.sanitizeBody(data),
          });
        }),
        catchError((error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          this.logger.error('요청 실패', {
            correlationId,
            requestId,
            method,
            url,
            statusCode,
            duration,
            error: {
              message: error.message,
              name: error.name,
              response: error.response,
            },
          });

          throw error;
        }),
      );
    });
  }

  private sanitizeBody(body: any): any {
    if (!body) return body;

    // 문자열은 그대로 반환
    if (typeof body === 'string') return body;

    // 배열은 각 요소를 재귀적으로 처리
    if (Array.isArray(body)) {
      return body.map((item) => this.sanitizeBody(item));
    }

    // 객체만 처리
    if (typeof body !== 'object') return body;

    const sanitized = { ...body };
    const sensitiveKeys = this.logger.getSanitizeKeys();

    for (const key of Object.keys(sanitized)) {
      if (sensitiveKeys.some((sensitive) => key.toLowerCase().includes(sensitive.toLowerCase()))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = this.sanitizeBody(sanitized[key]);
      }
    }

    return sanitized;
  }
}
