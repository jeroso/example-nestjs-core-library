import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { AxiosResponse, AxiosError } from 'axios';

import { NaverWorksBoardService } from './naver-works-board.service';
import { NaverWorksAuthService } from '../auth/naver-works-auth.service';
import { NaverWorksModuleOptions } from '../interfaces/naver-works-options.interface';
import {
  Board,
  GetBoardsResponse,
  Post,
  GetPostsResponse,
  GetPostReadersResponse,
  GetAttachmentsResponse,
} from '../interfaces/board.interface';

describe('NaverWorksBoardService', () => {
  let service: NaverWorksBoardService;
  let httpService: jest.Mocked<HttpService>;
  let authService: jest.Mocked<NaverWorksAuthService>;

  const mockOptions: NaverWorksModuleOptions = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    serviceAccount: 'test@example.com',
    privateKey: 'test-private-key',
    apiBaseUrl: 'https://www.worksapis.com',
    authBaseUrl: 'https://auth.worksmobile.com',
    domainId: 123456,
    scopes: ['board', 'board.read'],
  };

  const mockBoard: Board = {
    boardId: '100',
    boardName: 'Notice',
    description: 'Notice Description',
    createdTime: '2022-10-28T17:26:35+09:00',
    modifiedTime: '2022-10-28T17:26:35+09:00',
    displayOrder: 1,
    resourceLocation: 24101,
  };

  const mockPost: Post = {
    boardId: '100',
    postId: '1',
    title: 'Example title',
    readCount: 0,
    commentCount: 0,
    fileCount: 0,
    createdTime: '2022-10-28T17:26:35+09:00',
    modifiedTime: '2022-10-28T17:26:35+09:00',
    isMustRead: true,
    mustReadPeriod: {
      startDate: '2023-03-13',
      endDate: '2023-03-20',
    },
    body: '<h1>Example</h1> Insert body here.',
    enableComment: true,
    userId: 'userf7da-f82c-4284-13e7-030f3b4c756x',
    userName: 'Susan Nielsen',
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
          provide: NaverWorksBoardService,
          useFactory: (http: HttpService, auth: NaverWorksAuthService) => {
            return new NaverWorksBoardService(http, auth, mockOptions);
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

    service = module.get<NaverWorksBoardService>(NaverWorksBoardService);
    httpService = module.get(HttpService);
    authService = module.get(NaverWorksAuthService);

    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ==================== 게시판 API 테스트 ====================

  describe('getBoards', () => {
    it('게시판 목록을 성공적으로 조회해야 함', async () => {
      const mockResponse: GetBoardsResponse = {
        boards: [mockBoard],
        responseMetaData: {
          nextCursor: 'JlIBsfJogXpzDGY8OscZziqZpYqCAu3RbZbaFzBb1od6lWQtSdPUd2FIdCuaGgu8DA==',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<GetBoardsResponse>),
      );

      const result = await service.getBoards({ role: 'READER', count: 100 });

      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('게시판 목록 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Unauthorized' },
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getBoards()).rejects.toThrow('Failed to get boards: Unauthorized');
    });
  });

  describe('getBoard', () => {
    it('게시판을 성공적으로 조회해야 함', async () => {
      httpService.get.mockReturnValue(
        of({
          data: mockBoard,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<Board>),
      );

      const result = await service.getBoard('100');

      expect(result).toEqual(mockBoard);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/100'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('게시판 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Not Found' },
          status: 404,
          statusText: 'Not Found',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getBoard('999')).rejects.toThrow('Failed to get board 999: Not Found');
    });
  });

  // ==================== 게시글 API 테스트 ====================

  describe('getPosts', () => {
    it('게시글 목록을 성공적으로 조회해야 함', async () => {
      const mockResponse: GetPostsResponse = {
        posts: [
          {
            boardId: '100',
            postId: '1',
            title: 'Notice',
            readCount: 14,
            commentCount: 1,
            fileCount: 0,
            createdTime: '2022-10-28T17:26:35+09:00',
            modifiedTime: '2022-10-28T17:26:35+09:00',
            isMustRead: true,
            mustReadPeriod: {
              startDate: '2023-03-13',
              endDate: '2023-03-20',
            },
            resourceLocation: 24101,
            isUnread: true,
            userName: 'Susan Nielsen',
          },
        ],
        responseMetaData: {
          nextCursor: 'JlIBsfJogXpzDGY8OscZziqZpYqCAu3RbZbaFzBb1od6lWQtSdPUd2FIdCuaGgu8DA==',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<GetPostsResponse>),
      );

      const result = await service.getPosts('100', { count: 20 });

      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/100/posts'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('게시글 목록 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Forbidden' },
          status: 403,
          statusText: 'Forbidden',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getPosts('100')).rejects.toThrow(
        'Failed to get posts from board 100: Forbidden',
      );
    });
  });

  describe('getPost', () => {
    it('게시글을 성공적으로 조회해야 함', async () => {
      httpService.get.mockReturnValue(
        of({
          data: mockPost,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<Post>),
      );

      const result = await service.getPost('100', '1');

      expect(result).toEqual(mockPost);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/100/posts/1'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('게시글 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Not Found' },
          status: 404,
          statusText: 'Not Found',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getPost('100', '999')).rejects.toThrow(
        'Failed to get post 999 from board 100: Not Found',
      );
    });
  });

  describe('getRecentPosts', () => {
    it('최신글 목록을 성공적으로 조회해야 함', async () => {
      const mockResponse: GetPostsResponse = {
        posts: [
          {
            boardId: '100',
            postId: '1',
            title: 'Recent Post',
            readCount: 0,
            commentCount: 0,
            fileCount: 0,
            createdTime: '2022-10-28T17:26:35+09:00',
            isMustRead: false,
            resourceLocation: 24101,
            isUnread: true,
            userName: 'John Doe',
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor123',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<GetPostsResponse>),
      );

      const result = await service.getRecentPosts({ count: 40 });

      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/recent/posts'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('최신글 목록 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Internal Server Error' },
          status: 500,
          statusText: 'Internal Server Error',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getRecentPosts()).rejects.toThrow(
        'Failed to get recent posts: Internal Server Error',
      );
    });
  });

  describe('getMustReadPosts', () => {
    it('필독 게시글 목록을 성공적으로 조회해야 함', async () => {
      const mockResponse: GetPostsResponse = {
        posts: [
          {
            boardId: '100',
            postId: '1',
            title: 'Must Read Post',
            readCount: 100,
            commentCount: 5,
            fileCount: 2,
            createdTime: '2022-10-28T17:26:35+09:00',
            isMustRead: true,
            mustReadPeriod: {
              startDate: '2023-03-13',
              endDate: '2023-03-20',
            },
            resourceLocation: 24101,
            isUnread: false,
            userName: 'Admin User',
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor456',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<GetPostsResponse>),
      );

      const result = await service.getMustReadPosts({ count: 20 });

      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/must/posts'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('필독 게시글 목록 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Unauthorized' },
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getMustReadPosts()).rejects.toThrow(
        'Failed to get must-read posts: Unauthorized',
      );
    });
  });

  describe('getPostReaders', () => {
    it('게시글 읽은 멤버 목록을 성공적으로 조회해야 함', async () => {
      const mockResponse: GetPostReadersResponse = {
        readers: [
          {
            userId: 'user7149-0ccd-433d-1eba-04f69016660dc',
            userName: 'Susan Nielsen',
            isRead: true,
          },
          {
            userId: null,
            userName: 'Deleted User',
            isRead: false,
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor789',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<GetPostReadersResponse>),
      );

      const result = await service.getPostReaders('100', '1');

      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/100/posts/1/readers'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('게시글 읽은 멤버 목록 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Not Found' },
          status: 404,
          statusText: 'Not Found',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getPostReaders('100', '999')).rejects.toThrow(
        'Failed to get readers for post 999 in board 100: Not Found',
      );
    });
  });

  // ==================== 첨부 파일 API 테스트 ====================

  describe('getPostAttachments', () => {
    it('게시글 첨부 파일 목록을 성공적으로 조회해야 함', async () => {
      const mockResponse: GetAttachmentsResponse = {
        attachments: [
          {
            attachmentId: 'kr1.1234.5678.1000000000000000001.0.100000000004',
            fileName: 'ExampleFile.pdf',
            fileSize: 10240000,
            createdTime: '2022-10-28T17:26:35+09:00',
          },
        ],
        responseMetaData: {
          nextCursor: 'cursor111',
        },
      };

      httpService.get.mockReturnValue(
        of({
          data: mockResponse,
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        } as AxiosResponse<GetAttachmentsResponse>),
      );

      const result = await service.getPostAttachments('100', '1', { count: 10 });

      expect(result).toEqual(mockResponse);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining('/v1.0/boards/100/posts/1/attachments'),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
        }),
      );
    });

    it('게시글 첨부 파일 목록 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Forbidden' },
          status: 403,
          statusText: 'Forbidden',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(service.getPostAttachments('100', '1')).rejects.toThrow(
        'Failed to get attachments for post 1 in board 100: Forbidden',
      );
    });
  });

  describe('getPostAttachment', () => {
    it('게시글 첨부 파일 다운로드 URL을 성공적으로 조회해야 함', async () => {
      const mockLocationUrl = 'https://download.example.com/file123';

      httpService.get.mockReturnValue(
        of({
          data: '',
          status: 302,
          statusText: 'Found',
          headers: {
            location: mockLocationUrl,
          },
          config: {} as any,
        } as AxiosResponse),
      );

      const result = await service.getPostAttachment(
        '100',
        '1',
        'kr1.1234.5678.1000000000000000001.0.100000000004',
      );

      expect(result).toBe(mockLocationUrl);
      expect(authService.getAccessToken).toHaveBeenCalled();
      expect(httpService.get).toHaveBeenCalledWith(
        expect.stringContaining(
          '/v1.0/boards/100/posts/1/attachments/kr1.1234.5678.1000000000000000001.0.100000000004',
        ),
        expect.objectContaining({
          headers: {
            Authorization: 'Bearer mock-access-token',
          },
          maxRedirects: 0,
          validateStatus: expect.any(Function),
        }),
      );
    });

    it('Location 헤더가 없으면 에러를 throw해야 함', async () => {
      httpService.get.mockReturnValue(
        of({
          data: '',
          status: 302,
          statusText: 'Found',
          headers: {},
          config: {} as any,
        } as AxiosResponse),
      );

      await expect(service.getPostAttachment('100', '1', 'attachment-id')).rejects.toThrow(
        'Location header not found in response',
      );
    });

    it('게시글 첨부 파일 조회 실패 시 에러를 throw해야 함', async () => {
      const error: Partial<AxiosError> = {
        response: {
          data: { error: 'Not Found' },
          status: 404,
          statusText: 'Not Found',
          headers: {},
          config: {} as any,
        },
      };

      httpService.get.mockReturnValue(throwError(() => error));

      await expect(
        service.getPostAttachment('100', '999', 'invalid-attachment-id'),
      ).rejects.toThrow(
        'Failed to get attachment invalid-attachment-id for post 999 in board 100: Not Found',
      );
    });
  });
});
