import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';

import { NaverWorksAuthService } from './naver-works-auth.service';
import { NaverWorksModuleOptions, NaverWorksTokenResponse, StoredToken } from '../interfaces';

type MockCacheService = {
  get: jest.Mock;
  set: jest.Mock;
  del: jest.Mock;
  getClient: jest.Mock;
};

type MockRedisClient = {
  set: jest.Mock;
  get: jest.Mock;
  del: jest.Mock;
};

describe('NaverWorksAuthService', () => {
  let service: NaverWorksAuthService;
  let httpService: jest.Mocked<HttpService>;
  let cacheService: MockCacheService;
  let redisClient: MockRedisClient;

  const mockOptions: NaverWorksModuleOptions = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    serviceAccount: 'test@example.com',
    privateKey: `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCV0ybXR80K16L4
c7Ekk64jvlS+mSgV7PvpoAws/8qscYwODroxdN7sNLd7nAzUm6HNlFjckw2MKz3H
TM1FPeENaZFyJNJ90yNgh5oJ4T6hHCOsqs0pqxdnl/6lOdD6//cH7ktkljiYZM5Q
kMYkuQ2qruqtMlfJZT++M5ur+BAler4BIveChQn0y88JLouEf66ZGKJqC29sBQ8p
w8Yw/9/MLrnuGjb8l33mD6fv5mNZcU4FXsYEbNr0tSluxaj+zFfBk573Ct6eFfpj
uUf0l3hD3tpcSuUlMoxEcVlcuV9GGPZP71Tv/hnwaRCfqQ88OxBJbx0mZJoulssk
hJ8lYNBTAgMBAAECggEAPnERi4BzrrSfSb/h0JYx6dittf/byoOJm90lpe13WPY7
wjIWHH2SWMxBuiUX3dX9EdJlVIx/BW+SIElcdaKr9GyOfw1koqcH4/ev1bVH5lp1
bcWDmv2g0/5vVQorFCjwmiAQ0Nugu7arm70yr2Rmkz+yM7u7BYcKkWkt1HaeuBdz
2lCO6kyksYlyU6pbKzffN3TGr15bg+UK5dZcJOUnjOCm2miwA0vAVCIPufNyZzfT
9ymGgQ0AOlo4mkDYR3ZUlMfbwIgXOk404w3IBqWsvmD+Rk6Nw4S+VYVwH4L11d6h
u84bDIlA3CCnMpnVN6mj+n5EX5H+1oiAQ19sCZfn3QKBgQDKa1sFy0bJSrjndupf
zin4XZSnZUZLVOUpW/1lryj2KxaZCrO+fyqk19yQX7i+Cp7miR/q+pkI8FHXaVdj
PXf1zuI8BHoPi+8e2A2ZzFM4ga5obl65jzJO1T44nX18W1+aKU0dxYsu9LKMiQAq
/lhyhRG6ZSmFd36E4b1GeYVDTQKBgQC9e844wwiOhXQdRVt1awjWg3XJ/SntHNdk
i/GTYl42Suf3BSMC/8qpi+uzrIw2ZlS+S4H/8BSoZQGnL6LlGy8p1AV/FKCaovW9
B8zsotXqSe+UhC/BfJ/ZKcm4wNEvUdZu1zAXOieWDwoL9PItlTKQToGL9WGnqgMZ
TlyPU+tSHwKBgQCuI8+p22hpccRDNRWLGHUY+4EQxdrEoiOIAmCsYxWNOiJ1xTQ/
VW2dZSuWdRMdQ0vSrvNrlu2jOARgmnqYoOAb80DEO2G7EDrGQT7qKlMKEN63bwRF
BQFVurSNxkeXfZBwsslqLHGCEvesWYxwcGItG3fV8IPZE6UfsojAIXlZHQKBgAnp
Q+wsJ3JtAJnXWuVVZ+zwi2S5XUwNyiZ0O3qeFpd4a5G8LwylHJCpxPZs/BiMWbpq
cK5WfH4iame4UijxtxHVCUSQa6YrB/ePROTLz6ylmWaHU4gnYKUXTnnffBGhkjnR
/633WMK8nqXpdhF0UGTD9nq/pxACEI9uTeEhXpm5AoGBAJ4Kh7rZkW3QQ3/aRlvv
FtmT60d5SQ8PJJAkswI5SHxEPSOoSC8eRyMvvlKAAyr0wSeYuG4W2Qi3Lzi62Mt+
ngbGp9FoMpoF1/z7GTwNa0GHT5+NPzzfH3U3hdGtQ4gcI/up9aCDE+U48DS091Je
QQegMN1q4mmDy/2Fa/8h5GqU
-----END PRIVATE KEY-----`,
    domainId: 123456,
    scopes: ['directory.read', 'orgunit.read', 'user.read', 'user.profile.read'],
  };

  const mockTokenResponse: NaverWorksTokenResponse = {
    access_token: 'mock-access-token',
    refresh_token: 'mock-refresh-token',
    token_type: 'Bearer',
    expires_in: 86400,
    scope: 'directory.read orgunit.read user.read user.profile.read',
  };

  const mockStoredToken: StoredToken = {
    accessToken: 'mock-access-token',
    refreshToken: 'mock-refresh-token',
    issuedAt: Date.now(),
    expiresAt: Date.now() + 86400 * 1000,
    scope: 'directory.read orgunit.read user.read user.profile.read',
  };

  beforeEach(async () => {
    // Mock Redis client
    redisClient = {
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn().mockResolvedValue(null),
      del: jest.fn().mockResolvedValue(1),
    };

    // Mock CacheService
    cacheService = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      del: jest.fn().mockResolvedValue(undefined),
      getClient: jest.fn().mockResolvedValue(redisClient),
    };

    // Mock HttpService
    const mockHttpService = {
      post: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: NaverWorksAuthService,
          useFactory: (http: HttpService, cache: any) => {
            return new NaverWorksAuthService(http, mockOptions, cache);
          },
          inject: [HttpService, 'CacheService'],
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: 'CacheService',
          useValue: cacheService,
        },
      ],
    }).compile();

    service = module.get<NaverWorksAuthService>(NaverWorksAuthService);
    httpService = module.get(HttpService);

    // Suppress logger output in tests
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAccessToken', () => {
    it('캐시된 토큰이 유효하면 캐시에서 반환해야 함', async () => {
      // Arrange
      const validToken: StoredToken = {
        ...mockStoredToken,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10분 후 만료
      };
      cacheService.get.mockResolvedValue(validToken);

      // Act
      const result = await service.getAccessToken();

      // Assert
      expect(result).toBe(validToken.accessToken);
      expect(cacheService.get).toHaveBeenCalledWith('naver-works:token');
      expect(httpService.post).not.toHaveBeenCalled();
    });

    it('캐시가 비어있으면 새 토큰을 발급해야 함', async () => {
      // Arrange
      cacheService.get.mockResolvedValue(null);
      redisClient.set.mockResolvedValue('OK'); // 분산 락 획득
      httpService.post.mockReturnValue(
        of({
          data: mockTokenResponse,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getAccessToken();

      // Assert
      expect(result).toBe(mockTokenResponse.access_token);
      expect(httpService.post).toHaveBeenCalled();
      expect(cacheService.set).toHaveBeenCalled();
    });

    it('토큰이 만료되고 Refresh Token이 있으면 갱신해야 함', async () => {
      // Arrange
      const expiredToken: StoredToken = {
        ...mockStoredToken,
        expiresAt: Date.now() - 1000, // 이미 만료
      };
      cacheService.get.mockResolvedValueOnce(expiredToken); // 첫 번째 조회
      cacheService.get.mockResolvedValueOnce(expiredToken); // 락 획득 실패 시 재조회
      cacheService.get.mockResolvedValueOnce(expiredToken); // Double-checked locking

      redisClient.set.mockResolvedValue('OK'); // 분산 락 획득

      // Refresh token 성공
      httpService.post.mockReturnValue(
        of({
          data: mockTokenResponse,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getAccessToken();

      // Assert
      expect(result).toBe(mockTokenResponse.access_token);
      expect(httpService.post).toHaveBeenCalledWith(
        'https://auth.worksmobile.com/oauth2/v2.0/token',
        expect.stringContaining('grant_type=refresh_token'),
        expect.any(Object),
      );
    });

    it('Refresh Token 갱신 실패 시 JWT로 새 토큰을 발급해야 함', async () => {
      // Arrange
      const expiredToken: StoredToken = {
        ...mockStoredToken,
        expiresAt: Date.now() - 1000,
      };
      cacheService.get.mockResolvedValueOnce(expiredToken);
      cacheService.get.mockResolvedValueOnce(expiredToken);
      cacheService.get.mockResolvedValueOnce(expiredToken);

      redisClient.set.mockResolvedValue('OK');

      // Refresh token 실패 (401)
      httpService.post
        .mockReturnValueOnce(
          throwError(() => ({
            response: { status: 401, data: { error: 'invalid_token' } },
          })),
        )
        // JWT로 새 토큰 발급 성공
        .mockReturnValueOnce(
          of({
            data: mockTokenResponse,
          } as AxiosResponse),
        );

      // Act
      const result = await service.getAccessToken();

      // Assert
      expect(result).toBe(mockTokenResponse.access_token);
      expect(httpService.post).toHaveBeenCalledTimes(2); // refresh 실패 + JWT 발급 성공
    });

    it('분산 락 획득 실패하고 사용 가능한 토큰이 없으면 에러를 던져야 함', async () => {
      // Arrange
      cacheService.get.mockResolvedValue(null);
      redisClient.set.mockResolvedValue(null); // 락 획득 실패

      // Act & Assert
      await expect(service.getAccessToken()).rejects.toThrow(
        'Failed to acquire distributed lock for token issuance',
      );
    }, 15000); // 10초 재시도 + 여유 시간
  });

  describe('revokeToken', () => {
    it('토큰을 만료시키고 캐시에서 삭제해야 함', async () => {
      // Arrange
      cacheService.get.mockResolvedValue(mockStoredToken);
      httpService.post.mockReturnValue(of({ data: {} } as AxiosResponse));

      // Act
      await service.revokeToken();

      // Assert
      expect(httpService.post).toHaveBeenCalledWith(
        'https://auth.worksmobile.com/oauth2/v2.0/revoke',
        expect.stringContaining('token=mock-access-token'),
        expect.any(Object),
      );
      expect(cacheService.del).toHaveBeenCalledWith('naver-works:token');
    });

    it('캐시에 토큰이 없으면 아무것도 하지 않아야 함', async () => {
      // Arrange
      cacheService.get.mockResolvedValue(null);

      // Act
      await service.revokeToken();

      // Assert
      expect(httpService.post).not.toHaveBeenCalled();
      expect(cacheService.del).not.toHaveBeenCalled();
    });
  });

  describe('distributed lock', () => {
    it('토큰 발급 시 분산 락을 획득하고 완료 후 해제해야 함', async () => {
      // Arrange
      cacheService.get.mockResolvedValue(null);
      redisClient.set.mockResolvedValue('OK');
      httpService.post.mockReturnValue(
        of({
          data: mockTokenResponse,
        } as AxiosResponse),
      );

      // Act
      await service.getAccessToken();

      // Assert
      expect(redisClient.set).toHaveBeenCalledWith(
        expect.stringContaining('naver-works:token:lock'),
        expect.any(String),
        'EX',
        30,
        'NX',
      );
      expect(redisClient.del).toHaveBeenCalledWith(
        expect.stringContaining('naver-works:token:lock'),
      );
    });
  });

  describe('Refresh Token Rotation', () => {
    it('Rotation ON 설정을 처리해야 함 (새 Refresh Token 제공)', async () => {
      // Arrange
      const expiredToken: StoredToken = {
        ...mockStoredToken,
        expiresAt: Date.now() - 1000,
      };
      cacheService.get.mockResolvedValueOnce(expiredToken);
      cacheService.get.mockResolvedValueOnce(expiredToken);
      cacheService.get.mockResolvedValueOnce(expiredToken);

      redisClient.set.mockResolvedValue('OK');

      const newTokenResponse: NaverWorksTokenResponse = {
        ...mockTokenResponse,
        refresh_token: 'new-refresh-token', // 새 Refresh Token
      };

      httpService.post.mockReturnValue(
        of({
          data: newTokenResponse,
        } as AxiosResponse),
      );

      // Act
      await service.getAccessToken();

      // Assert
      const savedToken = cacheService.set.mock.calls[0][1];
      expect(savedToken.refreshToken).toBe('new-refresh-token');
    });

    it('Rotation OFF 설정을 처리해야 함 (기존 Refresh Token 유지)', async () => {
      // Arrange
      const expiredToken: StoredToken = {
        ...mockStoredToken,
        refreshToken: 'existing-refresh-token',
        expiresAt: Date.now() - 1000,
      };
      cacheService.get.mockResolvedValueOnce(expiredToken);
      cacheService.get.mockResolvedValueOnce(expiredToken);
      cacheService.get.mockResolvedValueOnce(expiredToken);

      redisClient.set.mockResolvedValue('OK');

      const tokenResponseWithoutRefresh: NaverWorksTokenResponse = {
        access_token: 'new-access-token',
        refresh_token: '', // Rotation OFF - 빈 문자열
        token_type: 'Bearer',
        expires_in: 86400,
        scope: 'directory.read orgunit.read user.read user.profile.read',
      };

      httpService.post.mockReturnValue(
        of({
          data: tokenResponseWithoutRefresh,
        } as AxiosResponse),
      );

      // Act
      await service.getAccessToken();

      // Assert
      const savedToken = cacheService.set.mock.calls[0][1];
      expect(savedToken.refreshToken).toBe('existing-refresh-token'); // 기존 것 유지
    });
  });
});
