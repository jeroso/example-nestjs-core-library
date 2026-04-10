import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { IS_PUBLIC_KEY, PARTIAL_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY, PERMISSIONS_KEY, RESOURCE_OWNER_KEY } from '../decorators/roles.decorator';
import { AuthModuleOptions } from '../interfaces/auth.interface';
import { AuthenticatedUser } from '../interfaces/user.interface';
import { AUTH_MODULE_OPTIONS } from '../constants';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly roleHierarchy: string[];

  constructor(
    private reflector: Reflector,
    @Optional() @Inject(AUTH_MODULE_OPTIONS) private options: AuthModuleOptions,
  ) {
    // 역할 계층 설정, 없으면 기본값 사용
    this.roleHierarchy = options?.roleHierarchy?.roles || ['admin', 'manager', 'user'];
  }

  canActivate(context: ExecutionContext): boolean {
    // Public 엔드포인트는 건너뛰기
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const isPartialPublic = this.reflector.getAllAndOverride<boolean>(PARTIAL_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic || isPartialPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser;

    // 인증되지 않은 사용자
    if (!user) {
      return false;
    }

    // 역할 확인
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole = this.checkRoles(user.roles || [], requiredRoles);
      if (!hasRole) {
        throw new ForbiddenException('Insufficient role privileges');
      }
    }

    // 권한 확인
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = this.checkPermissions(user.permissions || [], requiredPermissions);
      if (!hasPermission) {
        throw new ForbiddenException('Insufficient permission privileges');
      }
    }

    // 리소스 소유자 확인
    const resourceOwnerField = this.reflector.getAllAndOverride<string>(RESOURCE_OWNER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (resourceOwnerField) {
      const resourceOwnerId = this.getResourceOwnerId(request, resourceOwnerField);
      if (resourceOwnerId && resourceOwnerId !== user.userId) {
        // 최상위 권한은 모든 리소스에 접근 가능
        if (!this.hasTopLevelRole(user.roles || [])) {
          throw new ForbiddenException('You can only access your own resources');
        }
      }
    }

    return true;
  }

  private checkRoles(userRoles: string[], requiredRoles: string[]): boolean {
    // 사용자가 가진 역할 중 가장 높은 권한 찾기
    const userHighestRoleIndex = this.getHighestRoleIndex(userRoles);

    // 요구되는 역할 중 가장 낮은 권한 찾기 (하나라도 만족하면 되므로)
    const requiredLowestRoleIndex = this.getLowestRoleIndex(requiredRoles);

    // 사용자의 최고 권한이 요구되는 최저 권한보다 높거나 같으면 허용
    return (
      userHighestRoleIndex !== -1 &&
      requiredLowestRoleIndex !== -1 &&
      userHighestRoleIndex <= requiredLowestRoleIndex
    );
  }

  private checkPermissions(userPermissions: string[], requiredPermissions: string[]): boolean {
    // 모든 필요한 권한을 가지고 있어야 함
    return requiredPermissions.every((permission) => userPermissions.includes(permission));
  }

  private hasTopLevelRole(userRoles: string[]): boolean {
    // 최상위 역할(첫 번째 역할) 확인
    return userRoles.some((role) => role.toLowerCase() === this.roleHierarchy[0]?.toLowerCase());
  }

  private getHighestRoleIndex(userRoles: string[]): number {
    // 사용자가 가진 역할 중 가장 높은 권한의 인덱스 반환
    let highestIndex = -1;

    userRoles.forEach((role) => {
      const index = this.roleHierarchy.findIndex((r) => r.toLowerCase() === role.toLowerCase());
      if (index !== -1 && (highestIndex === -1 || index < highestIndex)) {
        highestIndex = index;
      }
    });

    return highestIndex;
  }

  private getLowestRoleIndex(requiredRoles: string[]): number {
    // 요구되는 역할 중 가장 낮은 권한의 인덱스 반환
    let lowestIndex = -1;

    requiredRoles.forEach((role) => {
      const index = this.roleHierarchy.findIndex((r) => r.toLowerCase() === role.toLowerCase());
      if (index !== -1 && (lowestIndex === -1 || index > lowestIndex)) {
        lowestIndex = index;
      }
    });

    return lowestIndex;
  }

  private getResourceOwnerId(request: any, field: string): string | undefined {
    // 경로 파라미터에서 확인
    if (request.params && request.params[field]) {
      return request.params[field];
    }

    // 요청 본문에서 확인
    if (request.body && request.body[field]) {
      return request.body[field];
    }

    // 쿼리 파라미터에서 확인
    if (request.query && request.query[field]) {
      return request.query[field];
    }

    return undefined;
  }
}
