import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as jwt from 'jsonwebtoken';
import { CACHE_SERVICE } from '@example-core/cache';

import {
  NaverWorksModuleOptions,
  JwtPayload,
  NaverWorksTokenResponse,
  StoredToken,
} from '../interfaces';

// CacheService 타입 정의 (선택적 의존성)
interface CacheService {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: any, options?: { ttl?: number }): Promise<void>;
  del(key: string): Promise<void>;
  getClient(): Promise<any>;
}

/**
 * 네이버웍스 JWT 인증 서비스
 */
@Injectable()
export class NaverWorksAuthService {
  private readonly logger = new Logger(NaverWorksAuthService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly options: NaverWorksModuleOptions,
    @Inject(CACHE_SERVICE) private readonly cacheService: CacheService,
  ) {
    this.logger.log('Redis cache enabled for token management');
  }

  /**
   * Access Token 가져오기 (자동 갱신)
   */
  async getAccessToken(): Promise<string> {
    try {
      this.logger.log(`getAccessToken called`);
      return await this.getAccessTokenWithRedis();
    } catch (error) {
      this.logger.error('Fatal error in getAccessToken', error);
      throw error;
    }
  }

  /**
   * Redis를 사용한 Access Token 가져오기
   */
  private async getAccessTokenWithRedis(): Promise<string> {
    const cacheKey = this.buildCacheKey();
    const lockKey = `${cacheKey}:lock`;

    // 1. 캐시에서 토큰 조회
    const cachedToken = await this.cacheService.get<StoredToken>(cacheKey);
    if (cachedToken && this.isTokenValidFromData(cachedToken)) {
      this.logger.log('Using cached token from Redis');
      return cachedToken.accessToken;
    }

    // 2. 분산 락 획득 (최대 10초 대기)
    const lockAcquired = await this.acquireDistributedLock(lockKey, 10000);
    if (!lockAcquired) {
      // 락 획득 실패 시 다시 캐시 확인 (다른 서버가 토큰 발급했을 가능성)
      const retryToken = await this.cacheService.get<StoredToken>(cacheKey);
      if (retryToken && this.isTokenValidFromData(retryToken)) {
        this.logger.log('Using token issued by another server');
        return retryToken.accessToken;
      }
      throw new Error('Failed to acquire distributed lock for token issuance');
    }

    try {
      // 3. 락 획득 후 다시 캐시 확인 (Double-checked locking)
      const doubleCheckedToken = await this.cacheService.get<StoredToken>(cacheKey);
      if (doubleCheckedToken && this.isTokenValidFromData(doubleCheckedToken)) {
        this.logger.log('Token already issued while waiting for lock');
        return doubleCheckedToken.accessToken;
      }

      // 4. Refresh Token으로 갱신 시도
      if (cachedToken?.refreshToken) {
        this.logger.log('Attempting to refresh access token with refresh token...');
        const refreshed = await this.tryRefreshToken(cacheKey, cachedToken.refreshToken);
        if (refreshed) {
          this.logger.log('Access token refreshed successfully with refresh token');
          return refreshed;
        }
        this.logger.warn('Refresh token expired or invalid, issuing new token with JWT...');
      }

      // 5. JWT로 새로운 토큰 발급
      this.logger.log('Issuing new access token with JWT...');
      const tokenResponse = await this.issueToken();

      // 6. Redis에 토큰 저장
      const storedToken = this.createStoredToken(tokenResponse);
      const ttl = Math.floor((storedToken.expiresAt - Date.now()) / 1000);
      await this.cacheService.set(cacheKey, storedToken, { ttl });

      this.logger.log('Token issued and stored in Redis successfully');
      return storedToken.accessToken;
    } finally {
      // 7. 분산 락 해제
      await this.releaseDistributedLock(lockKey);
    }
  }

  /**
   * Refresh Token으로 갱신 시도
   * @returns 성공 시 새 Access Token, 실패 시 null
   */
  private async tryRefreshToken(cacheKey: string, refreshToken: string): Promise<string | null> {
    const authUrl = this.options.authBaseUrl || 'https://auth.worksmobile.com';

    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'refresh_token');
      params.append('client_id', this.options.clientId);
      params.append('client_secret', this.options.clientSecret);
      params.append('refresh_token', refreshToken);

      const response = await firstValueFrom(
        this.httpService.post<NaverWorksTokenResponse>(
          `${authUrl}/oauth2/v2.0/token`,
          params.toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        ),
      );

      // Redis에 갱신된 토큰 저장
      const newToken = this.createStoredToken(response.data);

      // Refresh Token Rotation Off 시 기존 Refresh Token 유지
      if (!newToken.refreshToken) {
        this.logger.log('Refresh Token Rotation is Off, keeping existing refresh token');
        newToken.refreshToken = refreshToken;
      }

      const ttl = Math.floor((newToken.expiresAt - Date.now()) / 1000);
      await this.cacheService.set(cacheKey, newToken, { ttl });

      return newToken.accessToken;
    } catch (error: any) {
      // Refresh Token 만료 또는 무효화된 경우
      if (error.response?.status === 401 || error.response?.status === 400) {
        this.logger.warn('Refresh token is expired or invalid', error.response?.data);
        return null;
      }
      // 기타 에러는 throw
      this.logger.error('Failed to refresh access token', error.response?.data);
      throw new Error(
        `Failed to refresh access token: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 분산 락 획득 (Redis SETNX 사용)
   */
  private async acquireDistributedLock(lockKey: string, timeoutMs: number): Promise<boolean> {
    const redis = await this.cacheService.getClient();
    const startTime = Date.now();
    const lockValue = `${Date.now()}-${Math.random()}`;
    const lockTtl = 30; // 30초 후 자동 해제

    while (Date.now() - startTime < timeoutMs) {
      // SET NX EX: SET if Not eXists with EXpiration
      const result = await redis.set(lockKey, lockValue, 'EX', lockTtl, 'NX');
      if (result === 'OK') {
        this.logger.log(`Distributed lock acquired: ${lockKey}`);
        return true;
      }

      // 100ms 대기 후 재시도
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    this.logger.warn(`Failed to acquire distributed lock: ${lockKey}`);
    return false;
  }

  /**
   * 분산 락 해제
   */
  private async releaseDistributedLock(lockKey: string): Promise<void> {
    try {
      const redis = await this.cacheService.getClient();
      await redis.del(lockKey);
      this.logger.log(`Distributed lock released: ${lockKey}`);
    } catch (error) {
      this.logger.error(`Failed to release distributed lock: ${lockKey}`, error);
    }
  }

  /**
   * 캐시 키 생성
   */
  private buildCacheKey(): string {
    return 'naver-works:token';
  }

  /**
   * JWT 생성
   */
  private createJwt(): string {
    const now = Math.floor(Date.now() / 1000);
    const expiration = this.options.tokenExpiration || 3600;

    // JWT Payload 생성
    const payload: JwtPayload = {
      iss: this.options.clientId,
      sub: this.options.serviceAccount,
      iat: now,
      exp: now + expiration,
    };

    // RSA SHA-256으로 서명
    const token = jwt.sign(payload, this.options.privateKey, {
      algorithm: 'RS256',
      header: {
        alg: 'RS256',
        typ: 'JWT',
      },
    });

    return token;
  }

  /**
   * 토큰 발급
   */
  private async issueToken(): Promise<NaverWorksTokenResponse> {
    const authUrl = this.options.authBaseUrl || 'https://auth.worksmobile.com';
    const scopeString = this.options.scopes.join(' '); // 공백으로 연결

    try {
      this.logger.log(`Creating JWT token...`);
      const jwtToken = this.createJwt();
      this.logger.log(`JWT token created`);

      const params = new URLSearchParams();
      params.append('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer');
      params.append('client_id', this.options.clientId);
      params.append('client_secret', this.options.clientSecret);
      params.append('assertion', jwtToken);
      params.append('scope', scopeString);

      this.logger.log(
        `Requesting token from ${authUrl}/oauth2/v2.0/token with scopes: ${scopeString}`,
      );

      const response = await firstValueFrom(
        this.httpService.post<NaverWorksTokenResponse>(
          `${authUrl}/oauth2/v2.0/token`,
          params.toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        ),
      );

      this.logger.log('Access token issued successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to issue access token', {
        error: error.message,
        response: error.response?.data,
        status: error.response?.status,
        stack: error.stack,
      });
      throw new Error(
        `Failed to issue access token: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 토큰 데이터 생성
   */
  private createStoredToken(tokenResponse: NaverWorksTokenResponse): StoredToken {
    const now = Date.now();
    return {
      accessToken: tokenResponse.access_token,
      refreshToken: tokenResponse.refresh_token,
      issuedAt: now,
      expiresAt: now + tokenResponse.expires_in * 1000,
      scope: tokenResponse.scope,
    };
  }

  /**
   * 토큰이 유효한지 확인 (만료 5분 전까지 유효)
   */
  private isTokenValidFromData(token: StoredToken): boolean {
    const now = Date.now();
    const bufferTime = 5 * 60 * 1000; // 5분
    return now < token.expiresAt - bufferTime;
  }

  /**
   * 토큰 만료
   */
  async revokeToken(): Promise<void> {
    const cacheKey = this.buildCacheKey();
    const lockKey = `${cacheKey}:lock`;
    const storedToken = await this.cacheService.get<StoredToken>(cacheKey);

    if (!storedToken?.accessToken) {
      return;
    }

    const authUrl = this.options.authBaseUrl || 'https://auth.worksmobile.com';

    try {
      const params = new URLSearchParams();
      params.append('client_id', this.options.clientId);
      params.append('client_secret', this.options.clientSecret);
      params.append('token', storedToken.accessToken);

      await firstValueFrom(
        this.httpService.post(`${authUrl}/oauth2/v2.0/revoke`, params.toString(), {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }),
      );

      this.logger.log('Token revoked successfully');
      await this.cacheService.del(cacheKey);
      await this.cacheService.del(lockKey); // 락 키도 함께 삭제
    } catch (error: any) {
      this.logger.error('Failed to revoke token', error.response?.data);
      throw new Error(`Failed to revoke token: ${error.response?.data?.error || error.message}`);
    }
  }
}
