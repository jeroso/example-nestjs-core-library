export * from './prisma.interface';

/**
 * Connection Pool 설정
 */
export interface ConnectionPoolOptions {
  connectionLimit?: number;
  poolTimeout?: number;
  queryTimeout?: number;
  idleTimeout?: number;
  acquireTimeout?: number; // 커넥션 획득 대기 시간
}

/**
 * Database 모듈 옵션
 */
export interface DatabaseModuleOptions {
  isGlobal?: boolean;
  enableReader?: boolean;
  writerUrl?: string;
  readerUrl?: string;
  connectionOptions?: {
    writer?: ConnectionPoolOptions;
    reader?: ConnectionPoolOptions;
  };
}

/**
 * 트랜잭션 옵션
 */
export interface TransactionOptions {
  isolationLevel?: 'ReadUncommitted' | 'ReadCommitted' | 'RepeatableRead' | 'Serializable';
  maxWait?: number;
  timeout?: number;
  maxRetries?: number;
  retryDelay?: number;
}

/**
 * 페이지네이션 옵션
 */
export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * 페이지네이션 결과
 */
export interface PaginationResult<T> {
  items: T[];
  meta: {
    totalItems: number;
    itemCount: number;
    itemsPerPage: number;
    totalPages: number;
    currentPage: number;
  };
}

/**
 * 감사 정보 지원 모델
 */
export interface Auditable {
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string | null;
  updatedBy?: string | null;
}
