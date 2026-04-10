export const CACHE_MODULE_OPTIONS = Symbol('CACHE_MODULE_OPTIONS');
export const CACHE_MANAGER = Symbol('CACHE_MANAGER');
export const CACHE_KEY_METADATA = 'cache:key';
export const CACHE_TTL_METADATA = 'cache:ttl';
export const CACHEABLE_METADATA = 'cache:cacheable';
export const CACHE_EVICT_METADATA = 'cache:evict';
export const CACHE_PUT_METADATA = 'cache:put';

export const DEFAULT_TTL = 300; // 5분
export const DEFAULT_MAX_ITEMS = 10000;
export const DEFAULT_KEY_PREFIX = 'cache';
export const DEFAULT_COMPRESSION_THRESHOLD = 1024; // 1KB
