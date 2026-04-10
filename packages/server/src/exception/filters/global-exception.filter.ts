import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { LoggerService } from '@example-core/logger';
import { Request, Response } from 'express';

import { ErrorCode } from '../constants/error-codes';
import { BusinessException } from '../exceptions/business.exception';
import { IErrorDetail, IErrorResponse } from '../interfaces/exception.interface';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('GlobalExceptionFilter');
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // HttpException을 명시적으로 처리
    if (
      exception instanceof HttpException &&
      exception.getStatus() === HttpStatus.TOO_MANY_REQUESTS
    ) {
      const retryAfter = 10; // 기본값
      response.setHeader('Content-Type', 'application/problem+json');
      response.setHeader('Retry-After', String(retryAfter));

      const errorResponse = {
        type: '/errors/LIMIT_EXCEEDED',
        title: 'Rate Limit Exceeded',
        status: HttpStatus.TOO_MANY_REQUESTS,
        detail: exception.message || '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
        instance: request.url,
        timestamp: new Date().toISOString(),
        errorCode: 'LIMIT_EXCEEDED',
      };

      return response.status(HttpStatus.TOO_MANY_REQUESTS).json(errorResponse);
    }

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = ErrorCode.INTERNAL_SERVER_ERROR;
    let title = 'Internal Server Error';
    let detail = '내부 서버 오류가 발생했습니다';
    let errors: IErrorDetail[] | undefined;

    // BusinessException 처리
    if (exception instanceof BusinessException) {
      status = exception.getStatus();
      errorCode = exception.errorCode;
      detail = exception.message;
      errors = exception.details;
      title = this.getErrorTitle(errorCode);
    }
    // BadRequestException (Validation 에러) 처리
    else if (exception instanceof BadRequestException) {
      status = HttpStatus.BAD_REQUEST;
      errorCode = ErrorCode.VALIDATION_ERROR;
      title = 'Validation Error';
      detail = '입력값 검증에 실패했습니다';

      const exceptionResponse = exception.getResponse() as any;
      const validationErrors = exceptionResponse.message;

      if (Array.isArray(validationErrors)) {
        errors = this.formatValidationErrors(validationErrors);
      } else if (typeof validationErrors === 'string') {
        errors = [{ message: validationErrors }];
      }
    }
    // 일반 HttpException 처리
    else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;

        // Rate Limiting 처리 (SimpleRateLimitGuard에서 보낸 응답)
        if (
          status === HttpStatus.TOO_MANY_REQUESTS ||
          responseObj.statusCode === HttpStatus.TOO_MANY_REQUESTS
        ) {
          status = HttpStatus.TOO_MANY_REQUESTS;
          errorCode = ErrorCode.LIMIT_EXCEEDED;
          detail = responseObj.message || '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.';

          // retryAfter 헤더 처리
          if (responseObj.retryAfter) {
            response.setHeader('Retry-After', String(responseObj.retryAfter));
          }
        } else {
          errorCode = responseObj.errorCode || this.getDefaultErrorCode(status);
          detail = responseObj.message || exception.message;
          errors = responseObj.details || responseObj.errors;
        }
      } else {
        errorCode = this.getDefaultErrorCode(status);
        detail = exception.message;
      }

      title = this.getErrorTitle(errorCode);
    }
    // Error 인스턴스 처리
    else if (exception instanceof Error) {
      // Rate Limiting 에러 메시지 확인
      if (exception.message && exception.message.includes('요청이 너무 많습니다')) {
        status = HttpStatus.TOO_MANY_REQUESTS;
        errorCode = ErrorCode.LIMIT_EXCEEDED;
        title = 'Rate Limit Exceeded';
        detail = exception.message;
      }
      // 특정 에러 타입 처리
      else if (exception.name === 'MongoError' || exception.name === 'MongoServerError') {
        errorCode = ErrorCode.DATABASE_ERROR;
        title = 'Database Error';
        detail = '데이터베이스 오류가 발생했습니다';
      } else if (exception.name === 'JsonWebTokenError') {
        status = HttpStatus.UNAUTHORIZED;
        errorCode = ErrorCode.INVALID_TOKEN;
        title = 'Invalid Token';
        detail = '유효하지 않은 토큰입니다';
      } else if (exception.name === 'TokenExpiredError') {
        status = HttpStatus.UNAUTHORIZED;
        errorCode = ErrorCode.TOKEN_EXPIRED;
        title = 'Token Expired';
        detail = '토큰이 만료되었습니다';
      } else {
        detail = exception.message || detail;
      }
    }

    // RFC 7807 형식의 에러 응답
    const errorResponse: IErrorResponse = {
      type: `/errors/${errorCode}`,
      title,
      status,
      detail,
      instance: request.url,
      timestamp: new Date().toISOString(),
      correlationId: (request as any).correlationId,
      errorCode,
      errors,
    };

    // 로그 레벨 결정 및 로깅
    const logData: any = {
      message: `[${errorCode}] ${detail}`,
      correlationId: errorResponse.correlationId,
      method: request.method,
      url: request.url,
      status,
      errorCode,
      userId: (request as any).user?.id,
      ip: request.ip,
      userAgent: request.get('user-agent'),
      errors,
    };

    // 스택 트레이스 추가 (500 에러일 때만)
    if (status >= 500 && exception instanceof Error && exception.stack) {
      logData.stack = exception.stack;
      logData.exceptionName = exception.name;
    }

    // 5xx 서버 에러는 error 레벨, 4xx 클라이언트 에러는 warn 레벨로 로깅
    if (status >= 500) {
      this.logger.error(logData);
    } else if (status >= 400) {
      this.logger.warn(logData);
    }

    // Content-Type 헤더 설정 (RFC 7807 권장사항)
    response.setHeader('Content-Type', 'application/problem+json');

    response.status(status).json(errorResponse);
  }

  private getDefaultErrorCode(status: number): ErrorCode {
    switch (status) {
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.ALREADY_EXISTS;
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCode.LIMIT_EXCEEDED;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ErrorCode.EXTERNAL_SERVICE_ERROR;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }

  private getErrorTitle(errorCode: ErrorCode): string {
    switch (errorCode) {
      case ErrorCode.UNAUTHORIZED:
        return 'Unauthorized';
      case ErrorCode.FORBIDDEN:
        return 'Forbidden';
      case ErrorCode.NOT_FOUND:
        return 'Not Found';
      case ErrorCode.ALREADY_EXISTS:
        return 'Conflict';
      case ErrorCode.VALIDATION_ERROR:
        return 'Validation Error';
      case ErrorCode.LIMIT_EXCEEDED:
        return 'Rate Limit Exceeded';
      case ErrorCode.EXTERNAL_SERVICE_ERROR:
        return 'Service Unavailable';
      case ErrorCode.INVALID_TOKEN:
        return 'Invalid Token';
      case ErrorCode.TOKEN_EXPIRED:
        return 'Token Expired';
      case ErrorCode.DATABASE_ERROR:
        return 'Database Error';
      default:
        return 'Internal Server Error';
    }
  }

  private formatValidationErrors(errors: any[]): IErrorDetail[] {
    const formatted: IErrorDetail[] = [];

    for (const error of errors) {
      if (typeof error === 'string') {
        formatted.push({ message: error });
      } else if (error.constraints) {
        // class-validator 에러 객체
        const constraints = Object.values(error.constraints);
        for (const message of constraints) {
          formatted.push({
            field: error.property,
            value: error.value,
            message: message as string,
            constraint: Object.keys(error.constraints).find(
              (key) => error.constraints[key] === message,
            ),
          });
        }
      } else if (error.children && error.children.length > 0) {
        // 중첩된 객체 검증 에러
        const nestedErrors = this.formatNestedErrors(error.property, error.children);
        formatted.push(...nestedErrors);
      }
    }

    return formatted;
  }

  private formatNestedErrors(parentProperty: string, children: any[]): IErrorDetail[] {
    const formatted: IErrorDetail[] = [];

    for (const child of children) {
      const fieldPath = `${parentProperty}.${child.property}`;

      if (child.constraints) {
        const constraints = Object.values(child.constraints);
        for (const message of constraints) {
          formatted.push({
            field: fieldPath,
            value: child.value,
            message: message as string,
            constraint: Object.keys(child.constraints).find(
              (key) => child.constraints[key] === message,
            ),
          });
        }
      }

      if (child.children && child.children.length > 0) {
        const nestedErrors = this.formatNestedErrors(fieldPath, child.children);
        formatted.push(...nestedErrors);
      }
    }

    return formatted;
  }
}
