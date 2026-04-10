import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Inject,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { API_KEY_OPTIONS, SECURITY_MODULE_OPTIONS } from '../constants';
import { ApiKeyOptions, SecurityModuleOptions } from '../interfaces/security.interface';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    @Optional() protected readonly reflector?: Reflector,
    @Optional() @Inject(SECURITY_MODULE_OPTIONS) protected readonly options?: SecurityModuleOptions,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const apiKeyOptions = this.getApiKeyOptions(context);

    if (!apiKeyOptions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const apiKey = this.extractApiKey(request, apiKeyOptions);

    if (!apiKey) {
      throw new UnauthorizedException('API 키가 필요합니다.');
    }

    const isValid = await this.validateApiKey(apiKey, apiKeyOptions);

    if (!isValid) {
      throw new UnauthorizedException('유효하지 않은 API 키입니다.');
    }

    // API 키 정보를 request에 저장
    request.apiKey = apiKey;

    return true;
  }

  protected getApiKeyOptions(context: ExecutionContext): ApiKeyOptions | null {
    // reflector가 없으면 글로벌 옵션만 사용
    if (!this.reflector) {
      return this.options?.apiKey || null;
    }

    // 메서드 레벨 옵션
    const methodOptions = this.reflector.get<ApiKeyOptions>(API_KEY_OPTIONS, context.getHandler());

    if (methodOptions !== undefined) {
      // 빈 객체인 경우 글로벌 옵션과 병합
      if (methodOptions !== null && Object.keys(methodOptions).length === 0) {
        return this.options?.apiKey || methodOptions;
      }
      return methodOptions;
    }

    // 클래스 레벨 옵션
    const classOptions = this.reflector.get<ApiKeyOptions>(API_KEY_OPTIONS, context.getClass());

    if (classOptions !== undefined) {
      // 빈 객체인 경우 글로벌 옵션과 병합
      if (classOptions !== null && Object.keys(classOptions).length === 0) {
        return this.options?.apiKey || classOptions;
      }
      return classOptions;
    }

    // 글로벌 옵션
    return this.options?.apiKey || null;
  }

  protected extractApiKey(request: any, options: ApiKeyOptions): string | null {
    // 헤더에서 추출
    if (options.header) {
      const headerValue = request.headers[options.header.toLowerCase()];
      if (headerValue) {
        // Bearer 토큰 형식 처리
        if (typeof headerValue === 'string' && headerValue.startsWith('Bearer ')) {
          return headerValue.substring(7);
        }
        return headerValue;
      }
    }

    // 쿼리 파라미터에서 추출
    if (options.query) {
      const queryValue = request.query[options.query];
      if (queryValue) {
        return queryValue;
      }
    }

    // 기본 헤더 확인
    const defaultHeaders = ['x-api-key', 'api-key', 'authorization'];
    for (const header of defaultHeaders) {
      const value = request.headers[header];
      if (value) {
        if (typeof value === 'string' && value.startsWith('Bearer ')) {
          return value.substring(7);
        }
        return value;
      }
    }

    return null;
  }

  protected async validateApiKey(apiKey: string, options: ApiKeyOptions): Promise<boolean> {
    // 커스텀 검증 함수
    if (options.validateKey) {
      return await options.validateKey(apiKey);
    }

    // 정적 API 키 목록과 비교
    if (options.apiKeys && options.apiKeys.length > 0) {
      return options.apiKeys.includes(apiKey);
    }

    // 기본적으로 거부
    return false;
  }
}

/**
 * 선택적 API 키 Guard (API 키가 있으면 검증, 없어도 통과)
 */
@Injectable()
export class OptionalApiKeyGuard extends ApiKeyGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const apiKeyOptions = this.getApiKeyOptions(context);

    if (!apiKeyOptions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const apiKey = this.extractApiKey(request, apiKeyOptions);

    // API 키가 없으면 통과
    if (!apiKey) {
      return true;
    }

    // API 키가 있으면 검증
    const isValid = await this.validateApiKey(apiKey, apiKeyOptions);

    if (!isValid) {
      throw new UnauthorizedException('유효하지 않은 API 키입니다.');
    }

    request.apiKey = apiKey;
    return true;
  }

  protected getApiKeyOptions(context: ExecutionContext): ApiKeyOptions | null {
    // reflector가 없으면 글로벌 옵션만 사용
    if (!this.reflector) {
      return this.options?.apiKey || null;
    }

    const methodOptions = this.reflector.get<ApiKeyOptions>(API_KEY_OPTIONS, context.getHandler());

    if (methodOptions !== undefined) {
      return methodOptions;
    }

    const classOptions = this.reflector.get<ApiKeyOptions>(API_KEY_OPTIONS, context.getClass());

    if (classOptions !== undefined) {
      return classOptions;
    }

    return this.options?.apiKey || null;
  }

  protected extractApiKey(request: any, options: ApiKeyOptions): string | null {
    if (options.header) {
      const headerValue = request.headers[options.header.toLowerCase()];
      if (headerValue) {
        if (typeof headerValue === 'string' && headerValue.startsWith('Bearer ')) {
          return headerValue.substring(7);
        }
        return headerValue;
      }
    }

    if (options.query) {
      const queryValue = request.query[options.query];
      if (queryValue) {
        return queryValue;
      }
    }

    const defaultHeaders = ['x-api-key', 'api-key', 'authorization'];
    for (const header of defaultHeaders) {
      const value = request.headers[header];
      if (value) {
        if (typeof value === 'string' && value.startsWith('Bearer ')) {
          return value.substring(7);
        }
        return value;
      }
    }

    return null;
  }

  protected async validateApiKey(apiKey: string, options: ApiKeyOptions): Promise<boolean> {
    if (options.validateKey) {
      return await options.validateKey(apiKey);
    }

    if (options.apiKeys && options.apiKeys.length > 0) {
      return options.apiKeys.includes(apiKey);
    }

    return false;
  }
}
