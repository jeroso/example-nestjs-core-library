export enum ErrorCode {
  // 인증 관련 (1000번대)
  UNAUTHORIZED = 'AUTH_001',
  INVALID_TOKEN = 'AUTH_002',
  TOKEN_EXPIRED = 'AUTH_003',
  INVALID_CREDENTIALS = 'AUTH_004',
  ACCOUNT_LOCKED = 'AUTH_005',

  // 권한 관련 (2000번대)
  FORBIDDEN = 'PERM_001',
  INSUFFICIENT_PERMISSION = 'PERM_002',
  ROLE_NOT_FOUND = 'PERM_003',

  // 검증 관련 (3000번대)
  VALIDATION_ERROR = 'VAL_001',
  INVALID_FORMAT = 'VAL_002',
  REQUIRED_FIELD = 'VAL_003',
  INVALID_RANGE = 'VAL_004',
  DUPLICATE_VALUE = 'VAL_005',

  // 리소스 관련 (4000번대)
  NOT_FOUND = 'RES_001',
  ALREADY_EXISTS = 'RES_002',
  RESOURCE_LOCKED = 'RES_003',
  RESOURCE_EXPIRED = 'RES_004',

  // 비즈니스 로직 (5000번대)
  BUSINESS_ERROR = 'BIZ_001',
  INVALID_STATE = 'BIZ_002',
  OPERATION_NOT_ALLOWED = 'BIZ_003',
  LIMIT_EXCEEDED = 'BIZ_004',

  // 결제 관련 (6000번대)
  PAYMENT_FAILED = 'PAY_001',
  INSUFFICIENT_BALANCE = 'PAY_002',
  INVALID_PAYMENT_METHOD = 'PAY_003',
  PAYMENT_ALREADY_PROCESSED = 'PAY_004',
  REFUND_FAILED = 'PAY_005',

  // 외부 서비스 (7000번대)
  EXTERNAL_SERVICE_ERROR = 'EXT_001',
  TIMEOUT = 'EXT_002',
  NETWORK_ERROR = 'EXT_003',
  THIRD_PARTY_ERROR = 'EXT_004',

  // 시스템 관련 (9000번대)
  INTERNAL_SERVER_ERROR = 'SYS_001',
  DATABASE_ERROR = 'SYS_002',
  FILE_OPERATION_ERROR = 'SYS_003',
  CONFIGURATION_ERROR = 'SYS_004',
}

export const ErrorMessages: Record<ErrorCode, string> = {
  // 인증 관련
  [ErrorCode.UNAUTHORIZED]: '인증이 필요합니다',
  [ErrorCode.INVALID_TOKEN]: '유효하지 않은 토큰입니다',
  [ErrorCode.TOKEN_EXPIRED]: '토큰이 만료되었습니다',
  [ErrorCode.INVALID_CREDENTIALS]: '잘못된 인증 정보입니다',
  [ErrorCode.ACCOUNT_LOCKED]: '계정이 잠겨있습니다',

  // 권한 관련
  [ErrorCode.FORBIDDEN]: '접근 권한이 없습니다',
  [ErrorCode.INSUFFICIENT_PERMISSION]: '권한이 부족합니다',
  [ErrorCode.ROLE_NOT_FOUND]: '역할을 찾을 수 없습니다',

  // 검증 관련
  [ErrorCode.VALIDATION_ERROR]: '입력값 검증에 실패했습니다',
  [ErrorCode.INVALID_FORMAT]: '잘못된 형식입니다',
  [ErrorCode.REQUIRED_FIELD]: '필수 항목입니다',
  [ErrorCode.INVALID_RANGE]: '유효하지 않은 범위입니다',
  [ErrorCode.DUPLICATE_VALUE]: '중복된 값입니다',

  // 리소스 관련
  [ErrorCode.NOT_FOUND]: '리소스를 찾을 수 없습니다',
  [ErrorCode.ALREADY_EXISTS]: '이미 존재하는 리소스입니다',
  [ErrorCode.RESOURCE_LOCKED]: '리소스가 잠겨있습니다',
  [ErrorCode.RESOURCE_EXPIRED]: '리소스가 만료되었습니다',

  // 비즈니스 로직
  [ErrorCode.BUSINESS_ERROR]: '비즈니스 로직 오류가 발생했습니다',
  [ErrorCode.INVALID_STATE]: '유효하지 않은 상태입니다',
  [ErrorCode.OPERATION_NOT_ALLOWED]: '허용되지 않는 작업입니다',
  [ErrorCode.LIMIT_EXCEEDED]: '한도를 초과했습니다',

  // 결제 관련
  [ErrorCode.PAYMENT_FAILED]: '결제에 실패했습니다',
  [ErrorCode.INSUFFICIENT_BALANCE]: '잔액이 부족합니다',
  [ErrorCode.INVALID_PAYMENT_METHOD]: '유효하지 않은 결제 수단입니다',
  [ErrorCode.PAYMENT_ALREADY_PROCESSED]: '이미 처리된 결제입니다',
  [ErrorCode.REFUND_FAILED]: '환불에 실패했습니다',

  // 외부 서비스
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: '외부 서비스 오류가 발생했습니다',
  [ErrorCode.TIMEOUT]: '요청 시간이 초과되었습니다',
  [ErrorCode.NETWORK_ERROR]: '네트워크 오류가 발생했습니다',
  [ErrorCode.THIRD_PARTY_ERROR]: '서드파티 서비스 오류가 발생했습니다',

  // 시스템 관련
  [ErrorCode.INTERNAL_SERVER_ERROR]: '내부 서버 오류가 발생했습니다',
  [ErrorCode.DATABASE_ERROR]: '데이터베이스 오류가 발생했습니다',
  [ErrorCode.FILE_OPERATION_ERROR]: '파일 작업 중 오류가 발생했습니다',
  [ErrorCode.CONFIGURATION_ERROR]: '설정 오류가 발생했습니다',
};
