import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { of, throwError } from 'rxjs';

import { NaverWorksBotService } from './naver-works-bot.service';
import { NaverWorksAuthService } from '../auth';
import { NaverWorksModuleOptions } from '../interfaces';
import { NAVER_WORKS_MODULE_OPTIONS } from '../constants';

jest.mock('json-bigint', () => {
  return () => ({
    parse: jest.fn((data) => JSON.parse(data)),
  });
});

describe('NaverWorksBotService', () => {
  let service: NaverWorksBotService;
  let httpService: HttpService;
  let authService: NaverWorksAuthService;

  const mockOptions: NaverWorksModuleOptions = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    serviceAccount: 'test-service-account',
    privateKey: 'test-private-key',
    domainId: 100,
    scopes: ['bot'],
  };

  const mockAccessToken = 'test-access-token';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: NaverWorksBotService,
          useFactory: (http: HttpService, auth: NaverWorksAuthService) => {
            return new NaverWorksBotService(http, auth, mockOptions);
          },
          inject: [HttpService, NaverWorksAuthService],
        },
        {
          provide: HttpService,
          useValue: {
            post: jest.fn(),
          },
        },
        {
          provide: NaverWorksAuthService,
          useValue: {
            getAccessToken: jest.fn().mockResolvedValue(mockAccessToken),
          },
        },
        {
          provide: NAVER_WORKS_MODULE_OPTIONS,
          useValue: mockOptions,
        },
      ],
    }).compile();

    service = module.get<NaverWorksBotService>(NaverWorksBotService);
    httpService = module.get<HttpService>(HttpService);
    authService = module.get<NaverWorksAuthService>(NaverWorksAuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('sendMessageToChannel', () => {
    it('should successfully send a message to a channel', async () => {
      const botId = 123;
      const channelId = 'channel-123';
      const mockContent = { type: 'text', text: 'hello' };
      const mockResponse = { data: {} };

      jest.spyOn(httpService, 'post').mockReturnValueOnce(of(mockResponse) as any);

      const result = await service.sendMessageToChannel(botId, channelId, mockContent);

      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.post).toHaveBeenCalledWith(
        `https://www.worksapis.com/v1.0/bots/${botId}/channels/${channelId}/messages`,
        { content: mockContent },
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockAccessToken}`,
            'Content-Type': 'application/json',
          }),
        }),
      );
      expect(result).toEqual({});
    });

    it('should throw an error if sending message to channel fails', async () => {
      const botId = 123;
      const channelId = 'channel-123';
      const mockContent = { type: 'text', text: 'hello' };
      const mockError = {
        response: {
          data: {
            error: 'invalid_request',
            message: 'Invalid parameters',
          },
        },
      };

      jest.spyOn(httpService, 'post').mockReturnValueOnce(throwError(() => mockError));

      await expect(
        service.sendMessageToChannel(botId, channelId, mockContent),
      ).rejects.toThrow('Failed to send bot message to channel channel-123: invalid_request');
    });
  });

  describe('sendMessageToUser', () => {
    it('should successfully send a message to a user', async () => {
      const botId = 123;
      const userId = 'user-123';
      const mockContent = { type: 'text', text: 'hello' };
      const mockResponse = { data: {} };

      jest.spyOn(httpService, 'post').mockReturnValueOnce(of(mockResponse) as any);

      const result = await service.sendMessageToUser(botId, userId, mockContent);

      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.post).toHaveBeenCalledWith(
        `https://www.worksapis.com/v1.0/bots/${botId}/users/${userId}/messages`,
        { content: mockContent },
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: `Bearer ${mockAccessToken}`,
            'Content-Type': 'application/json',
          }),
        }),
      );
      expect(result).toEqual({});
    });

    it('should throw an error if sending message to user fails', async () => {
      const botId = 123;
      const userId = 'user-123';
      const mockContent = { type: 'text', text: 'hello' };
      const mockError = {
        response: {
          data: {
            error: 'invalid_request',
            message: 'Invalid parameters',
          },
        },
      };

      jest.spyOn(httpService, 'post').mockReturnValueOnce(throwError(() => mockError));

      await expect(service.sendMessageToUser(botId, userId, mockContent)).rejects.toThrow(
        'Failed to send bot message to user user-123: invalid_request',
      );
    });
  });
});
