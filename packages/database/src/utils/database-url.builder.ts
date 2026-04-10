const DEFAULT_MYSQL_PORT = 3306;
const DEFAULT_DATABASE = 'EXAMPLE2';

const WRITER_ENV_VARS = [
  'EXAMPLE_RDS_WRITER_DB_HOST',
  'EXAMPLE_RDS_DB_USER',
  'EXAMPLE_RDS_DB_PASSWORD',
] as const;

const READER_ENV_VARS = [
  'EXAMPLE_RDS_READER_DB_HOST',
  'EXAMPLE_RDS_READONLY_DB_USER',
  'EXAMPLE_RDS_READONLY_DB_PASSWORD',
] as const;

const hasAllEnvVars = (keys: readonly string[]): boolean => keys.every((key) => process.env[key]);

const buildMysqlUrl = (
  host: string,
  user: string,
  password: string,
  database = DEFAULT_DATABASE,
  port = DEFAULT_MYSQL_PORT,
): string => {
  const encodedPassword = encodeURIComponent(password);
  return `mysql://${user}:${encodedPassword}@${host}:${port}/${database}`;
};

const buildUrlFromEnvVars = (keys: readonly [string, string, string]): string | undefined => {
  if (!hasAllEnvVars(keys)) {
    return undefined;
  }
  return buildMysqlUrl(process.env[keys[0]]!, process.env[keys[1]]!, process.env[keys[2]]!);
};

/**
 * DATABASE_URL 또는 EKS secret 환경변수로부터 Writer URL 생성
 */
export const getDatabaseWriterUrl = (): string | undefined => {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  return buildUrlFromEnvVars(WRITER_ENV_VARS);
};

/**
 * DATABASE_READER_URL 또는 EKS secret 환경변수로부터 Reader URL 생성
 *
 * ⚠️ 주의: Reader URL이 설정되지 않은 경우 Writer URL로 fallback됩니다.
 * enableReader: true 사용 시 Reader 환경변수가 올바르게 설정되었는지 반드시 확인하세요.
 * Reader 설정 누락 시 모든 읽기 연산이 Writer DB로 전달되어 성능 문제가 발생할 수 있습니다.
 */
export const getDatabaseReaderUrl = (): string | undefined => {
  if (process.env.DATABASE_READER_URL) {
    return process.env.DATABASE_READER_URL;
  }

  const readerUrlFromEnv = buildUrlFromEnvVars(READER_ENV_VARS);
  if (readerUrlFromEnv) {
    return readerUrlFromEnv;
  }

  // ⚠️ Reader 설정이 없으면 Writer URL로 fallback (성능 영향 주의)
  return getDatabaseWriterUrl();
};
