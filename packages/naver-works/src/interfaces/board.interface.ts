/**
 * Board API Interfaces for NAVER WORKS
 * 게시판, 게시글, 첨부 파일 관련 인터페이스 정의
 */

import { ResponseMetaData } from './directory.interface';

// ==================== 게시판 (Board) ====================

/**
 * 게시판 정보
 */
export interface Board {
  /** 게시판 번호 */
  boardId: string;
  /** 게시판 제목 */
  boardName: string;
  /** 게시판 설명 */
  description?: string;
  /** 생성 시간 (YYYY-MM-DDThh:mm:ss) */
  createdTime: string;
  /** 수정 시간 (YYYY-MM-DDThh:mm:ss) */
  modifiedTime?: string;
  /** 게시판 순서 */
  displayOrder: number;
  /** 해당 리소스 위치 (지역 코드) */
  resourceLocation?: number;
}

/**
 * 게시판 목록 조회 Query Parameters
 */
export interface GetBoardsQueryParams {
  /** 게시판 권한 (READER: 읽기, WRITER: 쓰기) */
  role?: 'READER' | 'WRITER';
  /** 목록 조회 개수 (default: 100, min: 1, max: 200) */
  count?: number;
  /** 다음 목록 조회 시 사용하는 커서 */
  cursor?: string;
}

/**
 * 게시판 목록 조회 응답
 */
export interface GetBoardsResponse {
  boards: Board[];
  responseMetaData?: ResponseMetaData;
}

// ==================== 게시글 (Post) ====================

/**
 * 필독 기간
 */
export interface MustReadPeriod {
  /** 필독 시작일 (YYYY-MM-DD) */
  startDate: string;
  /** 필독 종료일 (YYYY-MM-DD) */
  endDate: string;
}

/**
 * 게시글 정보 (목록 조회용)
 */
export interface PostListItem {
  /** 게시판 번호 */
  boardId: string;
  /** 게시글 번호 */
  postId: string;
  /** 제목 */
  title: string;
  /** 읽은 횟수 */
  readCount: number;
  /** 댓글 수 */
  commentCount: number;
  /** 파일 수 */
  fileCount: number;
  /** 생성 시간 (YYYY-MM-DDThh:mm:ss) */
  createdTime: string;
  /** 수정 시간 (YYYY-MM-DDThh:mm:ss) */
  modifiedTime?: string;
  /** 현재 필독 여부 */
  isMustRead: boolean;
  /** 필독 기간 */
  mustReadPeriod?: MustReadPeriod;
  /** 해당 리소스 위치 (지역 코드) */
  resourceLocation?: number;
  /** 안 읽음 여부 */
  isUnread: boolean;
  /** 작성자 이름 */
  userName: string;
}

/**
 * 게시글 상세 정보
 */
export interface Post {
  /** 게시판 번호 */
  boardId: string;
  /** 게시글 번호 */
  postId: string;
  /** 제목 */
  title: string;
  /** 읽은 횟수 */
  readCount: number;
  /** 댓글 수 */
  commentCount: number;
  /** 파일 수 */
  fileCount: number;
  /** 생성 시간 (YYYY-MM-DDThh:mm:ss) */
  createdTime: string;
  /** 수정 시간 (YYYY-MM-DDThh:mm:ss) */
  modifiedTime?: string;
  /** 필독 여부 */
  isMustRead: boolean;
  /** 필독 기간 */
  mustReadPeriod?: MustReadPeriod;
  /** 내용 (HTML 형식) */
  body: string;
  /** 댓글 사용 여부 */
  enableComment: boolean;
  /** 작성자 ID (탈퇴한 계정이면 null) */
  userId?: string | null;
  /** 작성자 이름 */
  userName: string;
}

/**
 * 게시글 목록 조회 Query Parameters
 */
export interface GetPostsQueryParams {
  /** 목록 조회 개수 (default: 20, min: 1, max: 40) */
  count?: number;
  /** 다음 목록 조회 시 사용하는 커서 */
  cursor?: string;
}

/**
 * 게시글 목록 조회 응답
 */
export interface GetPostsResponse {
  posts: PostListItem[];
  responseMetaData?: ResponseMetaData;
}

// ==================== 읽은 멤버 (Reader) ====================

/**
 * 게시글 읽은 멤버 정보
 */
export interface PostReader {
  /** 작성자 ID (탈퇴한 계정이면 빈 값) */
  userId?: string | null;
  /** 작성자 이름 */
  userName: string;
  /** 읽음 여부 */
  isRead: boolean;
}

/**
 * 게시글 읽은 멤버 목록 조회 응답
 */
export interface GetPostReadersResponse {
  /** 읽은 멤버 목록 (최대 5000) */
  readers: PostReader[];
  responseMetaData?: ResponseMetaData;
}

// ==================== 첨부 파일 (Attachment) ====================

/**
 * 첨부 파일 정보
 */
export interface Attachment {
  /** 파일 ID */
  attachmentId: string;
  /** 파일 이름 */
  fileName: string;
  /** 파일 크기 (bytes) */
  fileSize: number;
  /** 생성 시간 (YYYY-MM-DDThh:mm:ss) */
  createdTime: string;
}

/**
 * 첨부 파일 목록 조회 Query Parameters
 */
export interface GetAttachmentsQueryParams {
  /** 목록 조회 개수 (default: 20, min: 1, max: 20) */
  count?: number;
  /** 다음 목록 조회 시 사용하는 커서 */
  cursor?: string;
}

/**
 * 첨부 파일 목록 조회 응답
 */
export interface GetAttachmentsResponse {
  attachments: Attachment[];
  responseMetaData?: ResponseMetaData;
}

// ==================== 공통 (Common) ====================
// ResponseMetaData는 directory.interface.ts에 정의되어 있음
