import { ErrorCode } from '../constants/error-codes';

export interface IErrorDetail {
  field?: string;
  value?: any;
  message: string;
  constraint?: string;
}

/**
 * RFC 7807 Problem Details for HTTP APIs
 * https://datatracker.ietf.org/doc/html/rfc7807
 */
export interface IErrorResponse {
  type: string; // URI reference that identifies the problem type
  title: string; // Short, human-readable summary
  status: number; // HTTP status code
  detail?: string; // Human-readable explanation specific to this occurrence
  instance?: string; // URI reference that identifies the specific occurrence

  // 추가 확장 필드들
  timestamp?: string;
  correlationId?: string;
  errorCode?: ErrorCode;
  errors?: IErrorDetail[]; // 상세 에러 정보 (validation errors 등)
  stack?: string; // 개발 환경에서만 포함
}

export interface IBusinessExceptionOptions {
  errorCode: ErrorCode;
  message?: string;
  details?: IErrorDetail[];
  statusCode?: number;
}

export interface IExceptionFilterMetadata {
  correlationId?: string;
  userId?: string;
  requestId?: string;
  [key: string]: any;
}

/**
 * 처리되지 않은 예외 이벤트 페이로드
 */
export interface IUnhandledExceptionEvent {
  exception: unknown;
  errorResponse: IErrorResponse;
  request: {
    method: string;
    url: string;
    headers: any;
    ip: string;
    userAgent: string;
    userId?: string;
  };
  timestamp: string;
}

/**
 * 에러 알림 인터페이스
 * 각 프로젝트에서 이를 구현하여 원하는 알림 시스템과 연동
 */
export interface IErrorNotifier {
  /**
   * 에러 알림 전송
   * @param error 에러 객체
   * @param context 에러 컨텍스트 정보
   * @param channel 알림 채널 (선택사항)
   */
  notify(error: Error, context: Record<string, any>, channel?: string): Promise<void>;
}
