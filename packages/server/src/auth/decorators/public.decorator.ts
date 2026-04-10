import { SetMetadata, applyDecorators } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * 인증을 건너뛰기 위한 Public 데코레이터
 * 이 데코레이터가 적용된 엔드포인트는 인증 없이 접근 가능
 * Swagger UI에서 자물쇠도 제거됨
 */
export const Public = () =>
  applyDecorators(
    SetMetadata(IS_PUBLIC_KEY, true),
    ApiSecurity({} as any), // Swagger 자물쇠 제거
  );

/**
 * 부분적으로 공개된 엔드포인트를 위한 데코레이터
 * 인증된 사용자와 비인증 사용자 모두 접근 가능하지만 다른 응답을 제공
 */
export const PARTIAL_PUBLIC_KEY = 'isPartialPublic';
export const PartialPublic = () => SetMetadata(PARTIAL_PUBLIC_KEY, true);
