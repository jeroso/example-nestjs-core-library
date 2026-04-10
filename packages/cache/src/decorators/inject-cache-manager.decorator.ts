import { Inject } from '@nestjs/common';

import { CacheService } from '../cache.service';

export const InjectCacheManager = () => Inject(CacheService);
