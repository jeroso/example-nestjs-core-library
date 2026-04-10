import {
  SetMetadata,
  createParamDecorator,
  ExecutionContext,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';

import { API_KEY_OPTIONS } from '../constants';
import { ApiKeyOptions } from '../interfaces/security.interface';
import { ApiKeyGuard } from '../guards/api-key.guard';

/**
 * API 키 설정 데코레이터 - Guard를 자동으로 적용
 */
export const RequireApiKey = (options?: ApiKeyOptions) =>
  applyDecorators(SetMetadata(API_KEY_OPTIONS, options || {}), UseGuards(ApiKeyGuard));

/**
 * API 키 스킵 데코레이터
 */
export const SkipApiKey = () => SetMetadata(API_KEY_OPTIONS, null);

/**
 * API 키 추출 파라미터 데코레이터
 */
export const ApiKey = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.apiKey;
});
