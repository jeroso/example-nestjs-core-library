import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import JSONbig from 'json-bigint';

import { NaverWorksAuthService } from '../auth/naver-works-auth.service';
import { NaverWorksModuleOptions } from '../interfaces/naver-works-options.interface';
import {
  Board,
  GetBoardsQueryParams,
  GetBoardsResponse,
  Post,
  GetPostsQueryParams,
  GetPostsResponse,
  GetPostReadersResponse,
  GetAttachmentsQueryParams,
  GetAttachmentsResponse,
} from '../interfaces/board.interface';

/**
 * NAVER WORKS Board API Service
 * 게시판, 게시글, 첨부 파일 관련 API를 제공합니다.
 * 댓글 관련 기능은 포함되지 않습니다.
 */
@Injectable()
export class NaverWorksBoardService {
  private readonly logger = new Logger(NaverWorksBoardService.name);
  private readonly apiBaseUrl: string;
  private readonly jsonBigParser = JSONbig({ storeAsString: true });

  constructor(
    private readonly httpService: HttpService,
    private readonly authService: NaverWorksAuthService,
    options: NaverWorksModuleOptions,
  ) {
    this.apiBaseUrl = options.apiBaseUrl || 'https://www.worksapis.com';
  }

  // ==================== 게시판 API ====================

  /**
   * 게시판 목록 조회
   * 권한에 따른 게시판 목록을 조회합니다.
   * @param params 게시판 목록 조회 파라미터
   * @returns 게시판 목록
   */
  async getBoards(params?: GetBoardsQueryParams): Promise<GetBoardsResponse> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    if (params?.role) {
      queryParams.append('role', params.role);
    }
    if (params?.count !== undefined) {
      queryParams.append('count', params.count.toString());
    }
    if (params?.cursor) {
      queryParams.append('cursor', params.cursor);
    }

    const url = `${this.apiBaseUrl}/v1.0/boards?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetBoardsResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(
        `Retrieved ${response.data.boards?.length || 0} boards with role: ${params?.role || 'READER'}`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to get boards', error.response?.data);
      throw new Error(`Failed to get boards: ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * 게시판 조회
   * 특정 게시판의 상세 정보를 조회합니다.
   * @param boardId 게시판 ID
   * @returns 게시판 정보
   */
  async getBoard(boardId: string): Promise<Board> {
    const accessToken = await this.authService.getAccessToken();
    const url = `${this.apiBaseUrl}/v1.0/boards/${boardId}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<Board>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(`Retrieved board ${boardId}: ${response.data.boardName}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get board ${boardId}`, error.response?.data);
      throw new Error(
        `Failed to get board ${boardId}: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  // ==================== 게시글 API ====================

  /**
   * 게시판의 게시글 목록 조회
   * 특정 게시판의 게시글 목록을 조회합니다.
   * @param boardId 게시판 ID
   * @param params 게시글 목록 조회 파라미터
   * @returns 게시글 목록
   */
  async getPosts(boardId: string, params?: GetPostsQueryParams): Promise<GetPostsResponse> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    if (params?.count !== undefined) {
      queryParams.append('count', params.count.toString());
    }
    if (params?.cursor) {
      queryParams.append('cursor', params.cursor);
    }

    const url = `${this.apiBaseUrl}/v1.0/boards/${boardId}/posts?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetPostsResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(`Retrieved ${response.data.posts?.length || 0} posts from board ${boardId}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get posts from board ${boardId}`, error.response?.data);
      throw new Error(
        `Failed to get posts from board ${boardId}: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 게시글 조회
   * 특정 게시글의 상세 정보를 조회합니다.
   * @param boardId 게시판 ID
   * @param postId 게시글 ID
   * @returns 게시글 정보
   */
  async getPost(boardId: string, postId: string): Promise<Post> {
    const accessToken = await this.authService.getAccessToken();
    const url = `${this.apiBaseUrl}/v1.0/boards/${boardId}/posts/${postId}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<Post>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(`Retrieved post ${postId} from board ${boardId}: ${response.data.title}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Failed to get post ${postId} from board ${boardId}`, error.response?.data);
      throw new Error(
        `Failed to get post ${postId} from board ${boardId}: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 최신글 목록 조회
   * 30일 이내에 작성된 최신글 목록을 조회합니다.
   * @param params 게시글 목록 조회 파라미터
   * @returns 최신글 목록
   */
  async getRecentPosts(params?: GetPostsQueryParams): Promise<GetPostsResponse> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    if (params?.count !== undefined) {
      queryParams.append('count', params.count.toString());
    }
    if (params?.cursor) {
      queryParams.append('cursor', params.cursor);
    }

    const url = `${this.apiBaseUrl}/v1.0/boards/recent/posts?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetPostsResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(`Retrieved ${response.data.posts?.length || 0} recent posts`);
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to get recent posts', error.response?.data);
      throw new Error(
        `Failed to get recent posts: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 필독 게시글 목록 조회
   * 필독 게시글 목록을 조회합니다.
   * @param params 게시글 목록 조회 파라미터
   * @returns 필독 게시글 목록
   */
  async getMustReadPosts(params?: GetPostsQueryParams): Promise<GetPostsResponse> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    if (params?.count !== undefined) {
      queryParams.append('count', params.count.toString());
    }
    if (params?.cursor) {
      queryParams.append('cursor', params.cursor);
    }

    const url = `${this.apiBaseUrl}/v1.0/boards/must/posts?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetPostsResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(`Retrieved ${response.data.posts?.length || 0} must-read posts`);
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to get must-read posts', error.response?.data);
      throw new Error(
        `Failed to get must-read posts: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 게시글 읽은 멤버 목록 조회
   * 게시글을 읽은 멤버 목록을 조회합니다.
   * @param boardId 게시판 ID
   * @param postId 게시글 ID
   * @returns 읽은 멤버 목록
   */
  async getPostReaders(boardId: string, postId: string): Promise<GetPostReadersResponse> {
    const accessToken = await this.authService.getAccessToken();
    const url = `${this.apiBaseUrl}/v1.0/boards/${boardId}/posts/${postId}/readers`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetPostReadersResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(
        `Retrieved ${response.data.readers?.length || 0} readers for post ${postId} in board ${boardId}`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Failed to get readers for post ${postId} in board ${boardId}`,
        error.response?.data,
      );
      throw new Error(
        `Failed to get readers for post ${postId} in board ${boardId}: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  // ==================== 첨부 파일 API ====================

  /**
   * 게시글 첨부 파일 목록 조회
   * 게시글의 첨부 파일 목록을 조회합니다.
   * @param boardId 게시판 ID
   * @param postId 게시글 ID
   * @param params 첨부 파일 목록 조회 파라미터
   * @returns 첨부 파일 목록
   */
  async getPostAttachments(
    boardId: string,
    postId: string,
    params?: GetAttachmentsQueryParams,
  ): Promise<GetAttachmentsResponse> {
    const accessToken = await this.authService.getAccessToken();

    const queryParams = new URLSearchParams();
    if (params?.count !== undefined) {
      queryParams.append('count', params.count.toString());
    }
    if (params?.cursor) {
      queryParams.append('cursor', params.cursor);
    }

    const url = `${this.apiBaseUrl}/v1.0/boards/${boardId}/posts/${postId}/attachments?${queryParams.toString()}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get<GetAttachmentsResponse>(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          transformResponse: [(data) => this.jsonBigParser.parse(data)],
        }),
      );

      this.logger.log(
        `Retrieved ${response.data.attachments?.length || 0} attachments for post ${postId} in board ${boardId}`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Failed to get attachments for post ${postId} in board ${boardId}`,
        error.response?.data,
      );
      throw new Error(
        `Failed to get attachments for post ${postId} in board ${boardId}: ${error.response?.data?.error || error.message}`,
      );
    }
  }

  /**
   * 게시글 첨부 파일 조회
   * 게시글의 특정 첨부 파일을 조회합니다.
   * HTTP 302 응답으로 location 헤더에 파일 접근 URL이 포함되어 반환됩니다.
   * @param boardId 게시판 ID
   * @param postId 게시글 ID
   * @param attachmentId 첨부 파일 ID
   * @returns Redirect URL (location 헤더)
   */
  async getPostAttachment(boardId: string, postId: string, attachmentId: string): Promise<string> {
    const accessToken = await this.authService.getAccessToken();
    const url = `${this.apiBaseUrl}/v1.0/boards/${boardId}/posts/${postId}/attachments/${attachmentId}`;

    try {
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          maxRedirects: 0,
          validateStatus: (status) => status === 302,
        }),
      );

      const locationUrl = response.headers['location'];
      if (!locationUrl) {
        throw new Error('Location header not found in response');
      }

      this.logger.log(
        `Retrieved attachment ${attachmentId} download URL for post ${postId} in board ${boardId}`,
      );
      return locationUrl;
    } catch (error: any) {
      this.logger.error(
        `Failed to get attachment ${attachmentId} for post ${postId} in board ${boardId}`,
        error.response?.data,
      );
      throw new Error(
        `Failed to get attachment ${attachmentId} for post ${postId} in board ${boardId}: ${error.response?.data?.error || error.message}`,
      );
    }
  }
}
