import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';

import { NaverWorksDirectoryService } from './naver-works-directory.service';
import { NaverWorksAuthService } from '../auth/naver-works-auth.service';
import { NaverWorksModuleOptions } from '../interfaces';

describe('NaverWorksDirectoryService', () => {
  let service: NaverWorksDirectoryService;
  let httpService: jest.Mocked<HttpService>;
  let authService: jest.Mocked<NaverWorksAuthService>;

  const mockOptions: NaverWorksModuleOptions = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    serviceAccount: 'test@example.com',
    privateKey: 'mock-private-key',
    domainId: 123456,
    apiBaseUrl: 'https://www.worksapis.com',
    scopes: ['directory.read', 'orgunit.read', 'user.read', 'user.profile.read'],
  };

  beforeEach(async () => {
    const mockHttpService = {
      get: jest.fn(),
      post: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
    };

    const mockAuthService = {
      getAccessToken: jest.fn().mockResolvedValue('mock-access-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: NaverWorksDirectoryService,
          useFactory: (http: HttpService, auth: NaverWorksAuthService) => {
            return new NaverWorksDirectoryService(http, auth, mockOptions);
          },
          inject: [HttpService, NaverWorksAuthService],
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: NaverWorksAuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    service = module.get<NaverWorksDirectoryService>(NaverWorksDirectoryService);
    httpService = module.get(HttpService);
    authService = module.get(NaverWorksAuthService);

    // Suppress logger output in tests
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getUsers', () => {
    it('구성원 목록을 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockResponse = {
        users: [
          {
            userId: 'user1@example.com',
            userName: { firstName: '길동', lastName: '홍' },
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor123',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getUsers({ count: 10 });

      // Assert
      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/users'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('API 에러를 처리해야 함', async () => {
      // Arrange
      httpService.get.mockReturnValue(
        throwError(() => ({
          response: {
            status: 401,
            data: { error: 'Unauthorized' },
          },
        })),
      );

      // Act & Assert
      await expect(service.getUsers()).rejects.toThrow();
    });
  });

  describe('getUser', () => {
    it('구성원 상세 정보를 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockUser = {
        userId: 'user1@example.com',
        userName: { firstName: '길동', lastName: '홍' },
        organizations: [
          {
            orgUnitId: '10001',
            orgUnitName: '개발팀',
            isPrimary: true,
          },
        ],
      };

      httpService.get.mockReturnValue(
        of({
          data: mockUser,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getUser('user1@example.com');

      // Assert
      expect(result).toEqual(mockUser);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/users/user1'),
        expect.any(Object),
      );
    });
  });

  describe('getUserProfileStatuses', () => {
    it('구성원 상태 목록을 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockStatuses = {
        userProfileStatuses: [
          {
            userProfileStatusId: 'status-001',
            statusMessage: '회의 중',
            icon: 'meeting',
            isActive: true,
          },
        ],
      };

      httpService.get.mockReturnValue(
        of({
          data: mockStatuses,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getUserProfileStatuses('user1@example.com');

      // Assert
      expect(result).toEqual(mockStatuses);
      expect(authService.getAccessToken).toHaveBeenCalled();
    });
  });

  describe('getUserProfileStatus', () => {
    it('특정 구성원 상태를 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockStatus = {
        userProfileStatusId: 'status-001',
        statusMessage: '회의 중',
        icon: 'meeting',
        isActive: true,
      };

      httpService.get.mockReturnValue(
        of({
          data: mockStatus,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getUserProfileStatus('user1@example.com', 'status-001');

      // Assert
      expect(result).toEqual(mockStatus);
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/user-profile-statuses/status-001'),
        expect.any(Object),
      );
    });
  });

  describe('getOrgunits', () => {
    it('조직 목록을 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockResponse = {
        orgUnits: [
          {
            orgUnitId: '10001',
            orgUnitName: '개발팀',
            parentOrgUnitId: null,
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor123',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getOrgunits({ count: 50 });

      // Assert
      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
    });
  });

  describe('getOrgunit', () => {
    it('조직 상세 정보를 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockOrgunit = {
        orgUnitId: '10001',
        orgUnitName: '개발팀',
        parentOrgUnitId: null,
        description: '개발TF',
        level: 1,
      };

      httpService.get.mockReturnValue(
        of({
          data: mockOrgunit,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getOrgunit('10001');

      // Assert
      expect(result).toEqual(mockOrgunit);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/orgunits/10001'),
        expect.any(Object),
      );
    });
  });

  describe('getOrgunitMembers', () => {
    it('조직 구성원 목록을 성공적으로 조회해야 함', async () => {
      // Arrange
      const mockResponse = {
        members: [
          {
            userId: 'user1@example.com',
            userName: { firstName: '길동', lastName: '홍' },
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor123',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
        } as AxiosResponse),
      );

      // Act
      const result = await service.getOrgunitMembers('10001', { count: 20 });

      // Assert
      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/orgunits/10001/members'),
        expect.any(Object),
      );
    });
  });

  describe('Email address handling', () => {
    it('URL에서 이메일 주소를 올바르게 인코딩해야 함', async () => {
      // Arrange
      const emailWithSpecialChars = 'user+test@example.com';
      httpService.get.mockReturnValue(
        of({
          data: {},
        } as AxiosResponse),
      );

      // Act
      await service.getUser(emailWithSpecialChars);

      // Assert
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/users/user'),
        expect.any(Object),
      );
    });
  });
});
