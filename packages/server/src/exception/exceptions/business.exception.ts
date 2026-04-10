import { HttpException, HttpStatus } from '@nestjs/common';

import { ErrorCode, ErrorMessages } from '../constants/error-codes';
import { IBusinessExceptionOptions, IErrorDetail } from '../interfaces/exception.interface';

export class BusinessException extends HttpException {
  public readonly errorCode: ErrorCode;
  public readonly details?: IErrorDetail[];

  constructor(options: IBusinessExceptionOptions) {
    const message =
      options.message || ErrorMessages[options.errorCode] || 'Business error occurred';
    const statusCode = options.statusCode || HttpStatus.BAD_REQUEST;

    super(
      {
        errorCode: options.errorCode,
        message,
        details: options.details,
      },
      statusCode,
    );

    this.errorCode = options.errorCode;
    this.details = options.details;
  }
}

export class ValidationException extends BusinessException {
  constructor(details: IErrorDetail[], message?: string) {
    super({
      errorCode: ErrorCode.VALIDATION_ERROR,
      message: message || '입력값 검증에 실패했습니다',
      details,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

export class AuthenticationException extends BusinessException {
  constructor(errorCode: ErrorCode = ErrorCode.UNAUTHORIZED, message?: string) {
    super({
      errorCode,
      message,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

export class AuthorizationException extends BusinessException {
  constructor(errorCode: ErrorCode = ErrorCode.FORBIDDEN, message?: string) {
    super({
      errorCode,
      message,
      statusCode: HttpStatus.FORBIDDEN,
    });
  }
}

export class ResourceNotFoundException extends BusinessException {
  constructor(resource: string, identifier?: string | number) {
    const message = identifier
      ? `${resource} (${identifier})를 찾을 수 없습니다`
      : `${resource}를 찾을 수 없습니다`;

    super({
      errorCode: ErrorCode.NOT_FOUND,
      message,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

export class ConflictException extends BusinessException {
  constructor(resource: string, message?: string) {
    super({
      errorCode: ErrorCode.ALREADY_EXISTS,
      message: message || `${resource}가 이미 존재합니다`,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

export class PaymentException extends BusinessException {
  constructor(
    errorCode: ErrorCode = ErrorCode.PAYMENT_FAILED,
    message?: string,
    details?: IErrorDetail[],
  ) {
    super({
      errorCode,
      message,
      details,
      statusCode: HttpStatus.PAYMENT_REQUIRED,
    });
  }
}

export class ExternalServiceException extends BusinessException {
  constructor(
    service: string,
    errorCode: ErrorCode = ErrorCode.EXTERNAL_SERVICE_ERROR,
    message?: string,
  ) {
    super({
      errorCode,
      message: message || `${service} 서비스 호출 중 오류가 발생했습니다`,
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    });
  }
}

export class RateLimitException extends BusinessException {
  constructor(retryAfter?: number) {
    const details = retryAfter
      ? [{ message: `${retryAfter}초 후에 다시 시도해주세요` }]
      : undefined;

    super({
      errorCode: ErrorCode.LIMIT_EXCEEDED,
      message: '요청 한도를 초과했습니다',
      details,
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
    });
  }
}
