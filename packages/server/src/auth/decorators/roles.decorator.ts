import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';

/**
 * 역할 기반 접근 제어를 위한 데코레이터
 * @param roles 허용된 역할 목록
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

/**
 * 권한 기반 접근 제어를 위한 데코레이터
 * @param permissions 허용된 권한 목록
 */
export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * 리소스 소유자 확인을 위한 데코레이터
 */
export const RESOURCE_OWNER_KEY = 'resourceOwner';
export const ResourceOwner = (field: string = 'userId') => SetMetadata(RESOURCE_OWNER_KEY, field);
