import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

import { IS_PUBLIC_KEY, PARTIAL_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class KeycloakAuthGuard extends AuthGuard('keycloak') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    // Public 데코레이터 확인
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Partial Public 확인
    const isPartialPublic = this.reflector.getAllAndOverride<boolean>(PARTIAL_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPartialPublic) {
      // 인증 시도하지만 실패해도 통과
      const result = super.canActivate(context);

      if (result instanceof Promise) {
        return result
          .then(() => true)
          .catch(() => {
            // 인증 실패해도 요청은 통과, user는 null
            const request = context.switchToHttp().getRequest();
            request.user = null;
            return true;
          });
      } else if (result instanceof Observable) {
        return new Observable((observer) => {
          result.subscribe({
            next: () => observer.next(true),
            error: () => {
              const request = context.switchToHttp().getRequest();
              request.user = null;
              observer.next(true);
              observer.complete();
            },
            complete: () => observer.complete(),
          });
        });
      }

      return result;
    }

    // 토큰이 없는 경우 즉시 실패 처리 (Strategy 호출 차단)
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('인증 토큰이 제공되지 않았습니다');
    }

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext): any {
    // Partial Public 엔드포인트에서는 user가 없어도 허용
    const isPartialPublic = this.reflector.getAllAndOverride<boolean>(PARTIAL_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPartialPublic && !user) {
      return null;
    }

    // 인증 에러 처리
    if (err || !user) {
      // "No auth token" 메시지 처리
      if (info?.message === 'No auth token') {
        throw new UnauthorizedException('인증 토큰이 제공되지 않았습니다');
      }

      // 기타 인증 실패 메시지
      const message = info?.message || 'Keycloak authentication failed';

      // UnauthorizedException으로 변환
      if (err instanceof UnauthorizedException) {
        throw err;
      }

      throw new UnauthorizedException(message);
    }

    return user;
  }
}
