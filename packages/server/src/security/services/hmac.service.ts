import * as crypto from 'crypto';
import { Injectable, Inject } from '@nestjs/common';

import { SECURITY_MODULE_OPTIONS } from '../constants';
import { SecurityModuleOptions } from '../interfaces/security.interface';

@Injectable()
export class HmacService {
  private readonly defaultSecret: string;

  constructor(@Inject(SECURITY_MODULE_OPTIONS) private readonly options: SecurityModuleOptions) {
    this.defaultSecret = options.crypto?.secretKey || '';
  }

  /**
   * HMAC 생성
   */
  create(data: string, secret?: string, algorithm: string = 'sha256'): string {
    const key = secret || this.defaultSecret;
    return crypto.createHmac(algorithm, key).update(data).digest('hex');
  }

  /**
   * HMAC 검증
   */
  verify(data: string, signature: string, secret?: string, algorithm: string = 'sha256'): boolean {
    const key = secret || this.defaultSecret;
    const expectedSignature = this.create(data, key, algorithm);

    // 타이밍 공격 방지
    return this.timingSafeEqual(signature, expectedSignature);
  }

  /**
   * HMAC-SHA256
   */
  sha256(data: string, secret?: string): string {
    return this.create(data, secret, 'sha256');
  }

  /**
   * HMAC-SHA512
   */
  sha512(data: string, secret?: string): string {
    return this.create(data, secret, 'sha512');
  }

  /**
   * HMAC-SHA1 (레거시 지원)
   */
  sha1(data: string, secret?: string): string {
    return this.create(data, secret, 'sha1');
  }

  /**
   * 객체 서명
   */
  signObject(obj: any, secret?: string, algorithm: string = 'sha256'): string {
    const data = this.normalizeObject(obj);
    return this.create(data, secret, algorithm);
  }

  /**
   * 객체 서명 검증
   */
  verifyObject(
    obj: any,
    signature: string,
    secret?: string,
    algorithm: string = 'sha256',
  ): boolean {
    const data = this.normalizeObject(obj);
    return this.verify(data, signature, secret, algorithm);
  }

  /**
   * 웹훅 서명 생성
   */
  createWebhookSignature(
    payload: string | Buffer,
    secret?: string,
    prefix: string = 'sha256=',
  ): string {
    const key = secret || this.defaultSecret;
    const signature = crypto.createHmac('sha256', key).update(payload).digest('hex');

    return `${prefix}${signature}`;
  }

  /**
   * 웹훅 서명 검증
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string,
    secret?: string,
    prefix: string = 'sha256=',
  ): boolean {
    const expectedSignature = this.createWebhookSignature(payload, secret, prefix);
    return this.timingSafeEqual(signature, expectedSignature);
  }

  /**
   * JWT 스타일 서명
   */
  createJwtSignature(header: any, payload: any, secret?: string): string {
    const key = secret || this.defaultSecret;
    const data = `${this.base64UrlEncode(JSON.stringify(header))}.${this.base64UrlEncode(JSON.stringify(payload))}`;

    const signature = crypto.createHmac('sha256', key).update(data).digest('base64url');

    return signature;
  }

  /**
   * JWT 스타일 서명 검증
   */
  verifyJwtSignature(header: string, payload: string, signature: string, secret?: string): boolean {
    const key = secret || this.defaultSecret;
    const data = `${header}.${payload}`;

    const expectedSignature = crypto.createHmac('sha256', key).update(data).digest('base64url');

    return this.timingSafeEqual(signature, expectedSignature);
  }

  /**
   * API 요청 서명 생성
   */
  createApiSignature(
    method: string,
    url: string,
    body: any,
    timestamp: number,
    secret?: string,
  ): string {
    const key = secret || this.defaultSecret;
    const bodyString = typeof body === 'string' ? body : JSON.stringify(body);
    const data = `${method.toUpperCase()}\n${url}\n${bodyString}\n${timestamp}`;

    return this.create(data, key);
  }

  /**
   * API 요청 서명 검증
   */
  verifyApiSignature(
    method: string,
    url: string,
    body: any,
    timestamp: number,
    signature: string,
    secret?: string,
    maxAge: number = 300000, // 5분
  ): boolean {
    // 타임스탬프 검증
    const now = Date.now();
    if (Math.abs(now - timestamp) > maxAge) {
      return false;
    }

    const expectedSignature = this.createApiSignature(method, url, body, timestamp, secret);

    return this.timingSafeEqual(signature, expectedSignature);
  }

  /**
   * 타이밍 공격 방지 비교
   */
  private timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    const bufferA = Buffer.from(a);
    const bufferB = Buffer.from(b);

    return crypto.timingSafeEqual(bufferA, bufferB);
  }

  /**
   * 객체 정규화
   */
  private normalizeObject(obj: any): string {
    if (typeof obj === 'string') {
      return obj;
    }

    // 키 정렬 후 JSON 문자열화
    return JSON.stringify(this.sortObjectKeys(obj));
  }

  /**
   * 객체 키 정렬
   */
  private sortObjectKeys(obj: any): any {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.sortObjectKeys(item));
    }

    const sorted: any = {};
    Object.keys(obj)
      .sort()
      .forEach((key) => {
        sorted[key] = this.sortObjectKeys(obj[key]);
      });

    return sorted;
  }

  /**
   * Base64 URL 인코딩
   */
  private base64UrlEncode(str: string): string {
    return Buffer.from(str)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  /**
   * 체크섬 생성
   */
  createChecksum(data: string | Buffer, algorithm: string = 'sha256'): string {
    return crypto.createHash(algorithm).update(data).digest('hex');
  }

  /**
   * 파일 체크섬 생성
   */
  async createFileChecksum(
    stream: NodeJS.ReadableStream,
    algorithm: string = 'sha256',
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash(algorithm);

      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }
}
