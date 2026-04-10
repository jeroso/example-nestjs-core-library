import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const ClientIp = createParamDecorator((data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();

  // 프록시를 통한 실제 IP 확인
  const forwarded = request.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = (forwarded as string).split(',');
    return ips[0].trim();
  }

  // 다른 프록시 헤더 확인
  const realIp = request.headers['x-real-ip'];
  if (realIp) {
    return realIp as string;
  }

  // CloudFlare
  const cfIp = request.headers['cf-connecting-ip'];
  if (cfIp) {
    return cfIp as string;
  }

  // 직접 연결
  return request.ip || request.socket.remoteAddress || '0.0.0.0';
});

export const UserAgent = createParamDecorator((data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();
  return request.headers['user-agent'] || 'Unknown';
});
