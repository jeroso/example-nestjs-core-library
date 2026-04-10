import { Injectable, NestMiddleware } from '@nestjs/common';

export interface CorsOptions {
  origin?: string | string[] | boolean | ((origin: string) => boolean);
  credentials?: boolean;
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  maxAge?: number;
  preflightContinue?: boolean;
  optionsSuccessStatus?: number;
  allowPrivateNetwork?: boolean;
}

@Injectable()
export class CorsMiddleware implements NestMiddleware {
  constructor(private readonly options: CorsOptions = {}) {
    this.options = {
      origin: true,
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      maxAge: 86400,
      optionsSuccessStatus: 204,
      allowPrivateNetwork: false,
      ...options,
    };
  }

  use(req: any, res: any, next: any) {
    const origin = req.headers.origin || '*';

    // Origin 처리
    if (this.isOriginAllowed(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }

    // Credentials
    if (this.options.credentials) {
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }

    // Methods
    if (this.options.methods && this.options.methods.length > 0) {
      res.setHeader('Access-Control-Allow-Methods', this.options.methods.join(','));
    }

    // Allowed Headers
    if (this.options.allowedHeaders && this.options.allowedHeaders.length > 0) {
      res.setHeader('Access-Control-Allow-Headers', this.options.allowedHeaders.join(','));
    }

    // Exposed Headers
    if (this.options.exposedHeaders && this.options.exposedHeaders.length > 0) {
      res.setHeader('Access-Control-Expose-Headers', this.options.exposedHeaders.join(','));
    }

    // Max Age
    if (this.options.maxAge) {
      res.setHeader('Access-Control-Max-Age', String(this.options.maxAge));
    }

    // Private Network Access
    if (
      this.options.allowPrivateNetwork &&
      req.headers['access-control-request-private-network'] === 'true'
    ) {
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }

    // Preflight 요청 처리
    if (req.method === 'OPTIONS') {
      if (!this.options.preflightContinue) {
        res.statusCode = this.options.optionsSuccessStatus || 204;
        res.end();
        return;
      }
    }

    next();
  }

  private isOriginAllowed(origin: string): boolean {
    const { origin: allowedOrigin } = this.options;

    if (allowedOrigin === true || allowedOrigin === '*') {
      return true;
    }

    if (allowedOrigin === false) {
      return false;
    }

    if (typeof allowedOrigin === 'string') {
      return origin === allowedOrigin;
    }

    if (Array.isArray(allowedOrigin)) {
      return allowedOrigin.includes(origin);
    }

    if (typeof allowedOrigin === 'function') {
      return allowedOrigin(origin);
    }

    return false;
  }
}

/**
 * 개발 환경용 CORS 미들웨어 (모든 origin 허용)
 */
@Injectable()
export class DevCorsMiddleware extends CorsMiddleware {
  constructor() {
    super({
      origin: true,
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['*'],
      exposedHeaders: ['*'],
    });
  }
}

/**
 * 프로덕션 환경용 CORS 미들웨어 (제한적)
 */
@Injectable()
export class ProdCorsMiddleware extends CorsMiddleware {
  constructor(allowedOrigins?: string[]) {
    super({
      origin: allowedOrigins || ['https://yourdomain.com'],
      credentials: true,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
      maxAge: 86400,
    });
  }
}

/**
 * API 전용 CORS 미들웨어
 */
@Injectable()
export class ApiCorsMiddleware extends CorsMiddleware {
  constructor() {
    super({
      origin: () => {
        // API 키가 있으면 모든 origin 허용
        return true;
      },
      credentials: false,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type', 'X-API-Key', 'Authorization'],
      exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
      maxAge: 3600,
    });
  }
}
