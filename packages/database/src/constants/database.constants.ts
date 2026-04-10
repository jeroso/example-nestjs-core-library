import { ConnectionPoolOptions } from '../interfaces';

/**
 * 기본 Connection Pool 설정
 */
export const DEFAULT_CONNECTION_POOL_OPTIONS: {
  writer: ConnectionPoolOptions;
  reader: ConnectionPoolOptions;
} = {
  writer: {
    connectionLimit: parseInt(process.env.DB_WRITER_CONNECTION_LIMIT || '10'),
    poolTimeout: parseInt(process.env.DB_WRITER_POOL_TIMEOUT || '10000'),
    queryTimeout: parseInt(process.env.DB_WRITER_QUERY_TIMEOUT || '60000'),
    idleTimeout: parseInt(process.env.DB_WRITER_IDLE_TIMEOUT || '300000'), // 5분
    acquireTimeout: parseInt(process.env.DB_WRITER_ACQUIRE_TIMEOUT || '60000'), // 1분
  },
  reader: {
    connectionLimit: parseInt(process.env.DB_READER_CONNECTION_LIMIT || '30'),
    poolTimeout: parseInt(process.env.DB_READER_POOL_TIMEOUT || '5000'),
    queryTimeout: parseInt(process.env.DB_READER_QUERY_TIMEOUT || '30000'),
    idleTimeout: parseInt(process.env.DB_READER_IDLE_TIMEOUT || '300000'), // 5분
    acquireTimeout: parseInt(process.env.DB_READER_ACQUIRE_TIMEOUT || '30000'), // 30초
  },
};

/**
 * Connection Pool 설정 병합 유틸리티
 */
export function mergeConnectionOptions(userOptions?: {
  writer?: ConnectionPoolOptions;
  reader?: ConnectionPoolOptions;
}): { writer: ConnectionPoolOptions; reader: ConnectionPoolOptions } {
  return {
    writer: {
      ...DEFAULT_CONNECTION_POOL_OPTIONS.writer,
      ...userOptions?.writer,
    },
    reader: {
      ...DEFAULT_CONNECTION_POOL_OPTIONS.reader,
      ...userOptions?.reader,
    },
  };
}
