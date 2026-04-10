import { Injectable, OnModuleInit } from '@nestjs/common';

import { CacheService } from './cache.service';
import { setGlobalCacheService } from './internal/global-cache';

@Injectable()
export class CacheInitializer implements OnModuleInit {
  constructor(private readonly cacheService: CacheService) {}

  onModuleInit() {
    setGlobalCacheService(this.cacheService);
  }
}
