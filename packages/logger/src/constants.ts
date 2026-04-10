export const LOGGER_MODULE_OPTIONS = Symbol('LOGGER_MODULE_OPTIONS');
export const CORRELATION_ID_HEADER = 'x-correlation-id';
export const REQUEST_ID_HEADER = 'x-request-id';

export const DEFAULT_SANITIZE_KEYS = [
  'password',
  'token',
  'secret',
  'apiKey',
  'authorization',
  'cookie',
  'jwt',
  'accessToken',
  'refreshToken',
  'privateKey',
  'creditCard',
  'cvv',
  'ssn',
  'pin',
];
