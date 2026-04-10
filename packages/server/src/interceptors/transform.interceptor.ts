import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { ApiResponseDto } from '../dto/response.dto';

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponseDto<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponseDto<T>> {
    const request = context.switchToHttp().getRequest<Request>();
    const startTime = Date.now();

    return next.handle().pipe(
      map((data) => {
        // 이미 ApiResponseDto 형식인 경우 그대로 반환
        if (data instanceof ApiResponseDto) {
          data.path = data.path || request.url;
          data.duration = data.duration || Date.now() - startTime;
          return data;
        }

        // PaginatedResponseDto 형식인 경우
        if (data && typeof data === 'object' && 'items' in data && 'meta' in data) {
          return new ApiResponseDto({
            success: true,
            data,
            timestamp: new Date().toISOString(),
            path: request.url,
            duration: Date.now() - startTime,
          });
        }

        // 일반 데이터를 ApiResponseDto로 변환
        return new ApiResponseDto({
          success: true,
          data,
          timestamp: new Date().toISOString(),
          path: request.url,
          duration: Date.now() - startTime,
        });
      }),
    );
  }
}
