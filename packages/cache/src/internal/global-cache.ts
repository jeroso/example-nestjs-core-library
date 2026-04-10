import { CacheService } from '../cache.service';

let globalCacheService: CacheService | null = null;

export function setGlobalCacheService(service: CacheService): void {
  globalCacheService = service;
}

export function getGlobalCacheService(): CacheService | null {
  return globalCacheService;
}
