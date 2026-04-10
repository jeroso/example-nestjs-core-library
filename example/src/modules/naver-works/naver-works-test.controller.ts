import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiParam, ApiResponse } from '@nestjs/swagger';
import { NaverWorksDirectoryService, NaverWorksBoardService } from '@example-core/naver-works';

/**
 * 네이버웍스 Directory API 테스트 컨트롤러
 * 문서: https://developers.worksmobile.com/kr/docs/directory
 */
@ApiTags('NAVER WORKS API')
@Controller('naver-works')
export class NaverWorksTestController {
  constructor(
    private readonly directoryService: NaverWorksDirectoryService,
    private readonly boardService: NaverWorksBoardService,
  ) {}

  // ==================== 구성원 관련 API ====================

  /**
   * 구성원 목록 조회
   * Required Scope: directory.read
   * API: GET /directory/v1/users
   */
  @ApiOperation({
    summary: '구성원 목록 조회',
    description: `
      NAVER WORKS 도메인의 구성원 목록을 조회합니다.

      **주요 기능:**
      - 페이지네이션 지원 (cursor 기반)
      - VIP 구성원 필터링
      - 이름 또는 생성일 기준 정렬
      - 오름차순/내림차순 정렬 지원

      **Required Scope:** directory.read
    `,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 구성원 수 (기본값: 100, 최대: 100)',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서 (이전 응답의 responseMetaData.nextCursor 값)',
    required: false,
    type: String,
  })
  @ApiQuery({
    name: 'searchFilterType',
    description: 'VIP 구성원만 조회',
    required: false,
    enum: ['VIP'],
  })
  @ApiQuery({
    name: 'orderBy',
    description: '정렬 기준 (NAME: 이름순, CREATED_TIME: 생성일순)',
    required: false,
    enum: ['NAME', 'CREATED_TIME'],
  })
  @ApiQuery({
    name: 'sortOrder',
    description: '정렬 순서',
    required: false,
    enum: ['ASCENDING', 'DESCENDING'],
  })
  @ApiResponse({
    status: 200,
    description: '구성원 목록 조회 성공',
    schema: {
      example: {
        users: [
          {
            domainId: 300026354,
            userId: 'user@company.com',
            email: 'user@company.com',
            userName: { firstName: '길동', lastName: '홍' },
            isAdministrator: false,
            isPending: false,
            isSuspended: false,
          },
        ],
        responseMetaData: {
          nextCursor: 'eyJpZCI6MTIzNDU2fQ==',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 401, description: '인증 실패 (유효하지 않은 액세스 토큰)' })
  @ApiResponse({ status: 403, description: '권한 없음 (directory.read 스코프 필요)' })
  @Get('users')
  async getUsers(
    @Query('count') count?: string,
    @Query('cursor') cursor?: string,
    @Query('searchFilterType') searchFilterType?: 'VIP',
    @Query('orderBy') orderBy?: 'NAME' | 'CREATED_TIME',
    @Query('sortOrder') sortOrder?: 'ASCENDING' | 'DESCENDING',
  ) {
    return await this.directoryService.getUsers({
      count: count ? parseInt(count, 10) : undefined,
      cursor,
      searchFilterType,
      orderBy,
      sortOrder,
    });
  }

  /**
   * 구성원 상세 조회
   * Supported Scopes: user.read, user.profile.read, user.email.read
   * API: GET /directory/v1/users/{userId}
   *
   * 반환되는 정보는 scope에 따라 달라집니다:
   * - user.read: 모든 정보 조회 가능
   * - user.profile.read: 프로필 정보 (이름, 전화번호 등)
   * - user.email.read: 이메일 정보만
   */
  @ApiOperation({
    summary: '구성원 상세 조회',
    description: `
      특정 구성원의 상세 정보를 조회합니다.

      **조회 가능 정보 (scope에 따라 다름):**
      - user.read: 기본 정보, 조직 정보, 직무/직책, 휴가 정보, 계정 상태
      - user.profile.read: 프로필 정보 (이름, 전화번호, 프로필 이미지 등)
      - user.email.read: 이메일 정보만

      **Supported Scopes:** user.read, user.profile.read, user.email.read
    `,
  })
  @ApiParam({
    name: 'userId',
    description: '사용자 ID 또는 이메일 (예: user@company.com)',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '구성원 정보 조회 성공',
    schema: {
      example: {
        domainId: 300026354,
        userId: 'user@company.com',
        email: 'user@company.com',
        userName: { firstName: '길동', lastName: '홍' },
        organizations: [
          {
            orgUnitId: '10001',
            orgUnitName: '개발팀',
            isPrimary: true,
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없음' })
  @Get('users/:userId')
  async getUser(@Param('userId') userId: string) {
    return await this.directoryService.getUser(userId);
  }

  /**
   * 구성원 상태 목록 조회
   * Required Scope: directory.user.status.read
   * API: GET /directory/v1/users/{userId}/user-profile-statuses
   */
  @ApiOperation({
    summary: '구성원 상태 목록 조회',
    description: `
      특정 구성원의 상태 메시지 목록을 조회합니다.

      **주요 정보:**
      - 상태 메시지 내용
      - 상태 아이콘
      - 상태 시작/종료 시간
      - 활성화 여부

      **Required Scope:** directory.user.status.read
    `,
  })
  @ApiParam({
    name: 'userId',
    description: '사용자 ID 또는 이메일 (예: user@company.com)',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '구성원 상태 목록 조회 성공',
    schema: {
      example: {
        userProfileStatuses: [
          {
            userProfileStatusId: 'status-001',
            statusMessage: '회의 중',
            icon: 'meeting',
            startTime: '2024-01-01T09:00:00Z',
            endTime: '2024-01-01T10:00:00Z',
            isActive: true,
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없음' })
  @Get('users/:userId/user-profile-statuses')
  async getUserProfileStatuses(@Param('userId') userId: string) {
    return await this.directoryService.getUserProfileStatuses(userId);
  }

  /**
   * 구성원 상태 조회
   * Required Scope: directory.user.status.read
   * API: GET /directory/v1/users/{userId}/user-profile-statuses/{userProfileStatusId}
   */
  @ApiOperation({
    summary: '구성원 상태 조회',
    description: `
      특정 구성원의 특정 상태 메시지를 조회합니다.

      **조회 가능 정보:**
      - 상태 메시지 상세 내용
      - 상태 아이콘
      - 상태 시작/종료 시간
      - 활성화 여부

      **Required Scope:** directory.user.status.read
    `,
  })
  @ApiParam({
    name: 'userId',
    description: '사용자 ID 또는 이메일 (예: user@company.com)',
    type: String,
  })
  @ApiParam({
    name: 'userProfileStatusId',
    description: '상태 ID',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '구성원 상태 조회 성공',
    schema: {
      example: {
        userProfileStatusId: 'status-001',
        statusMessage: '회의 중',
        icon: 'meeting',
        startTime: '2024-01-01T09:00:00Z',
        endTime: '2024-01-01T10:00:00Z',
        isActive: true,
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 404, description: '상태를 찾을 수 없음' })
  @Get('users/:userId/user-profile-statuses/:userProfileStatusId')
  async getUserProfileStatus(
    @Param('userId') userId: string,
    @Param('userProfileStatusId') userProfileStatusId: string,
  ) {
    return await this.directoryService.getUserProfileStatus(userId, userProfileStatusId);
  }

  // ==================== 조직 관련 API ====================

  /**
   * 조직 목록 조회
   * Required Scope: directory.read
   * API: GET /directory/v1/orgunits
   */
  @ApiOperation({
    summary: '조직 목록 조회',
    description: `
      NAVER WORKS 도메인의 조직(부서) 목록을 조회합니다.

      **주요 기능:**
      - 전체 조직 목록 조회
      - 페이지네이션 지원 (cursor 기반)
      - 상위/하위 조직 관계 확인

      **Required Scope:** directory.read
    `,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 조직 수 (기본값: 100, 최대: 100)',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서 (이전 응답의 responseMetaData.nextCursor 값)',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '조직 목록 조회 성공',
    schema: {
      example: {
        orgUnits: [
          {
            orgUnitId: '10001',
            orgUnitName: '개발팀',
            parentOrgUnitId: null,
          },
          {
            orgUnitId: '10002',
            orgUnitName: '백엔드팀',
            parentOrgUnitId: '10001',
          },
        ],
        responseMetaData: {
          nextCursor: 'eyJpZCI6MTAwMDJ9',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @Get('orgunits')
  async getOrgunits(@Query('count') count?: string, @Query('cursor') cursor?: string) {
    return await this.directoryService.getOrgunits({
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  /**
   * 조직 조회
   * Required Scope: directory.read
   * API: GET /directory/v1/orgunits/{orgUnitId}
   */
  @ApiOperation({
    summary: '조직 조회',
    description: `
      특정 조직의 상세 정보를 조회합니다.

      **조회 가능 정보:**
      - 조직 ID 및 이름
      - 상위 조직 정보
      - 조직 설명
      - 조직 레벨

      **Required Scope:** directory.read
    `,
  })
  @ApiParam({
    name: 'orgUnitId',
    description: '조직 ID (예: 10001)',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '조직 정보 조회 성공',
    schema: {
      example: {
        orgUnitId: '10001',
        orgUnitName: '개발팀',
        parentOrgUnitId: null,
        description: '소프트웨어 개발 부서',
        level: 1,
      },
    },
  })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 404, description: '조직을 찾을 수 없음' })
  @Get('orgunits/:orgUnitId')
  async getOrgunit(@Param('orgUnitId') orgUnitId: string) {
    return await this.directoryService.getOrgunit(orgUnitId);
  }

  /**
   * 조직 구성원 목록 조회
   * Required Scope: directory.read
   * API: GET /directory/v1/orgunits/{orgUnitId}/members
   */
  @ApiOperation({
    summary: '조직 구성원 목록 조회',
    description: `
      특정 조직에 속한 구성원 목록을 조회합니다.

      **주요 기능:**
      - 조직별 구성원 조회
      - 페이지네이션 지원 (cursor 기반)
      - 구성원 상세 정보 포함

      **Required Scope:** directory.read
    `,
  })
  @ApiParam({
    name: 'orgUnitId',
    description: '조직 ID (예: 10001)',
    type: String,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 구성원 수 (기본값: 100, 최대: 100)',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서 (이전 응답의 responseMetaData.nextCursor 값)',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '조직 구성원 목록 조회 성공',
    schema: {
      example: {
        members: [
          {
            userId: 'user@company.com',
            email: 'user@company.com',
            userName: { firstName: '길동', lastName: '홍' },
            organizations: [
              {
                orgUnitId: '10001',
                orgUnitName: '개발팀',
                isPrimary: true,
              },
            ],
          },
        ],
        responseMetaData: {
          nextCursor: 'eyJpZCI6MTIzNDU2fQ==',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: '잘못된 요청' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  @ApiResponse({ status: 404, description: '조직을 찾을 수 없음' })
  @Get('orgunits/:orgUnitId/members')
  async getOrgunitMembers(
    @Param('orgUnitId') orgUnitId: string,
    @Query('count') count?: string,
    @Query('cursor') cursor?: string,
  ) {
    return await this.directoryService.getOrgunitMembers(orgUnitId, {
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  // ==================== 게시판 관련 API ====================

  /**
   * 게시판 목록 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards
   */
  @ApiOperation({
    summary: '게시판 목록 조회',
    description: `
      권한에 따른 게시판 목록을 조회합니다.

      **주요 기능:**
      - 권한별 게시판 필터링 (READER: 읽기, WRITER: 쓰기)
      - 페이지네이션 지원 (cursor 기반)

      **Required Scope:** board.read
    `,
  })
  @ApiQuery({
    name: 'role',
    description: '게시판 권한 (READER: 읽기, WRITER: 쓰기)',
    required: false,
    enum: ['READER', 'WRITER'],
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 게시판 수',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '게시판 목록 조회 성공',
  })
  @Get('boards')
  async getBoards(
    @Query('role') role?: 'READER' | 'WRITER',
    @Query('count') count?: string,
    @Query('cursor') cursor?: string,
  ) {
    return await this.boardService.getBoards({
      role,
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  /**
   * 게시판 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/{boardId}
   */
  @ApiOperation({
    summary: '게시판 조회',
    description: `
      특정 게시판의 상세 정보를 조회합니다.

      **Required Scope:** board.read
    `,
  })
  @ApiParam({
    name: 'boardId',
    description: '게시판 ID (int64)',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '게시판 조회 성공',
  })
  @Get('boards/:boardId')
  async getBoard(@Param('boardId') boardId: string) {
    return await this.boardService.getBoard(boardId);
  }

  // ==================== 게시글 관련 API ====================

  /**
   * 게시판의 게시글 목록 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/{boardId}/posts
   */
  @ApiOperation({
    summary: '게시판의 게시글 목록 조회',
    description: `
      특정 게시판의 게시글 목록을 조회합니다.

      **주요 기능:**
      - 페이지네이션 지원 (cursor 기반)

      **Required Scope:** board.read
    `,
  })
  @ApiParam({
    name: 'boardId',
    description: '게시판 ID (int64)',
    type: String,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 게시글 수',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '게시글 목록 조회 성공',
  })
  @Get('boards/:boardId/posts')
  async getPosts(
    @Param('boardId') boardId: string,
    @Query('count') count?: string,
    @Query('cursor') cursor?: string,
  ) {
    return await this.boardService.getPosts(boardId, {
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  /**
   * 게시글 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/{boardId}/posts/{postId}
   */
  @ApiOperation({
    summary: '게시글 조회',
    description: `
      특정 게시글의 상세 정보를 조회합니다.

      **Required Scope:** board.read
    `,
  })
  @ApiParam({
    name: 'boardId',
    description: '게시판 ID (int64)',
    type: String,
  })
  @ApiParam({
    name: 'postId',
    description: '게시글 ID (int64)',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '게시글 조회 성공',
  })
  @Get('boards/:boardId/posts/:postId')
  async getPost(@Param('boardId') boardId: string, @Param('postId') postId: string) {
    return await this.boardService.getPost(boardId, postId);
  }

  /**
   * 최신글 목록 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/recent/posts
   */
  @ApiOperation({
    summary: '최신글 목록 조회',
    description: `
      30일 이내에 작성된 최신글 목록을 조회합니다.

      **Required Scope:** board.read
    `,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 게시글 수',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '최신글 목록 조회 성공',
  })
  @Get('boards/recent/posts')
  async getRecentPosts(@Query('count') count?: string, @Query('cursor') cursor?: string) {
    return await this.boardService.getRecentPosts({
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  /**
   * 필독 게시글 목록 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/must/posts
   */
  @ApiOperation({
    summary: '필독 게시글 목록 조회',
    description: `
      필독 게시글 목록을 조회합니다.

      **Required Scope:** board.read
    `,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 게시글 수',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '필독 게시글 목록 조회 성공',
  })
  @Get('boards/must/posts')
  async getMustReadPosts(@Query('count') count?: string, @Query('cursor') cursor?: string) {
    return await this.boardService.getMustReadPosts({
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  /**
   * 게시글 읽은 멤버 목록 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/{boardId}/posts/{postId}/readers
   */
  @ApiOperation({
    summary: '게시글 읽은 멤버 목록 조회',
    description: `
      게시글을 읽은 멤버 목록을 조회합니다.

      **Required Scope:** board.read
    `,
  })
  @ApiParam({
    name: 'boardId',
    description: '게시판 ID (int64)',
    type: String,
  })
  @ApiParam({
    name: 'postId',
    description: '게시글 ID (int64)',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '읽은 멤버 목록 조회 성공',
  })
  @Get('boards/:boardId/posts/:postId/readers')
  async getPostReaders(@Param('boardId') boardId: string, @Param('postId') postId: string) {
    return await this.boardService.getPostReaders(boardId, postId);
  }

  // ==================== 첨부 파일 관련 API ====================

  /**
   * 게시글 첨부 파일 목록 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/{boardId}/posts/{postId}/attachments
   */
  @ApiOperation({
    summary: '게시글 첨부 파일 목록 조회',
    description: `
      게시글의 첨부 파일 목록을 조회합니다.

      **Required Scope:** board.read
    `,
  })
  @ApiParam({
    name: 'boardId',
    description: '게시판 ID (int64)',
    type: String,
  })
  @ApiParam({
    name: 'postId',
    description: '게시글 ID (int64)',
    type: String,
  })
  @ApiQuery({
    name: 'count',
    description: '조회할 첨부 파일 수',
    required: false,
    type: Number,
  })
  @ApiQuery({
    name: 'cursor',
    description: '페이지네이션 커서',
    required: false,
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '첨부 파일 목록 조회 성공',
  })
  @Get('boards/:boardId/posts/:postId/attachments')
  async getPostAttachments(
    @Param('boardId') boardId: string,
    @Param('postId') postId: string,
    @Query('count') count?: string,
    @Query('cursor') cursor?: string,
  ) {
    return await this.boardService.getPostAttachments(boardId, postId, {
      count: count ? parseInt(count, 10) : undefined,
      cursor,
    });
  }

  /**
   * 게시글 첨부 파일 조회
   * Required Scope: board.read
   * API: GET /v1.0/boards/{boardId}/posts/{postId}/attachments/{attachmentId}
   */
  @ApiOperation({
    summary: '게시글 첨부 파일 조회',
    description: `
      게시글의 특정 첨부 파일을 조회합니다.
      HTTP 302 응답으로 location 헤더에 파일 접근 URL이 포함되어 반환됩니다.

      **Required Scope:** board.read
    `,
  })
  @ApiParam({
    name: 'boardId',
    description: '게시판 ID (int64)',
    type: String,
  })
  @ApiParam({
    name: 'postId',
    description: '게시글 ID (int64)',
    type: String,
  })
  @ApiParam({
    name: 'attachmentId',
    description: '첨부 파일 ID',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: '첨부 파일 다운로드 URL 조회 성공',
  })
  @Get('boards/:boardId/posts/:postId/attachments/:attachmentId')
  async getPostAttachment(
    @Param('boardId') boardId: string,
    @Param('postId') postId: string,
    @Param('attachmentId') attachmentId: string,
  ) {
    return await this.boardService.getPostAttachment(boardId, postId, attachmentId);
  }
}
