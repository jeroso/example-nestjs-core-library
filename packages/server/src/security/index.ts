// Module
export { SecurityModule } from './security.module';

// Guards
export { ApiKeyGuard, OptionalApiKeyGuard } from './guards/api-key.guard';
export { GlobalRateLimitGuard } from './guards/global-rate-limit.guard';

// Decorators
export { RequireApiKey, SkipApiKey, ApiKey } from './decorators/api-key.decorator';
export { RateLimit, SkipRateLimit } from './decorators/rate-limit.decorator';

// Services
export { CryptoService } from './services/crypto.service';
export { HashingService } from './services/hashing.service';
export { HmacService } from './services/hmac.service';

// Middleware
export {
  CorsMiddleware,
  DevCorsMiddleware,
  ProdCorsMiddleware,
  ApiCorsMiddleware,
  CorsOptions,
} from './middleware/cors.middleware';

// Utils
export { TokenGenerator } from './utils/token-generator.util';

// Interfaces
export * from './interfaces/security.interface';

// Constants
export { SECURITY_MODULE_OPTIONS, API_KEY_OPTIONS } from './constants';
