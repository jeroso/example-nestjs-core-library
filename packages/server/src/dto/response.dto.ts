import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IPaginationMeta, IPaginationLinks } from '../interfaces/pagination.interface';

export class ApiResponseDto<T = any> {
  @ApiProperty({ description: '성공 여부', example: true })
  success: boolean = true;

  @ApiPropertyOptional({ description: '응답 데이터' })
  data?: T;

  @ApiPropertyOptional({ description: '응답 메시지', example: '성공적으로 처리되었습니다' })
  message?: string;

  @ApiProperty({ description: '응답 시간', example: '2024-01-01T12:00:00.000Z' })
  timestamp: string = new Date().toISOString();

  @ApiPropertyOptional({ description: '요청 경로', example: '/api/users' })
  path?: string;

  @ApiPropertyOptional({ description: '처리 시간(ms)', example: 123 })
  duration?: number;

  constructor(partial: Partial<ApiResponseDto<T>>) {
    Object.assign(this, partial);
    if (!this.timestamp) {
      this.timestamp = new Date().toISOString();
    }
    if (this.success === undefined) {
      this.success = true;
    }
  }

  static success<T>(data?: T, message?: string): ApiResponseDto<T> {
    return new ApiResponseDto({
      success: true,
      data,
      message: message || '성공적으로 처리되었습니다',
    });
  }

  static error(message: string, data?: any): ApiResponseDto {
    return new ApiResponseDto({
      success: false,
      message,
      data,
    });
  }
}

export class PaginationMetaDto implements IPaginationMeta {
  @ApiProperty({ description: '현재 페이지', example: 1 })
  page: number;

  @ApiProperty({ description: '페이지당 항목 수', example: 10 })
  limit: number;

  @ApiProperty({ description: '전체 항목 수', example: 100 })
  totalItems: number;

  @ApiProperty({ description: '전체 페이지 수', example: 10 })
  totalPages: number;

  @ApiProperty({ description: '이전 페이지 존재 여부', example: false })
  hasPrevious: boolean;

  @ApiProperty({ description: '다음 페이지 존재 여부', example: true })
  hasNext: boolean;

  constructor(page: number, limit: number, totalItems: number) {
    this.page = page;
    this.limit = limit;
    this.totalItems = totalItems;
    this.totalPages = Math.ceil(totalItems / limit);
    this.hasPrevious = page > 1;
    this.hasNext = page < this.totalPages;
  }
}

export class PaginationLinksDto implements IPaginationLinks {
  @ApiPropertyOptional({ description: '첫 페이지 링크' })
  first?: string;

  @ApiPropertyOptional({ description: '이전 페이지 링크' })
  previous?: string;

  @ApiProperty({ description: '현재 페이지 링크' })
  current: string;

  @ApiPropertyOptional({ description: '다음 페이지 링크' })
  next?: string;

  @ApiPropertyOptional({ description: '마지막 페이지 링크' })
  last?: string;

  constructor(route: string, page: number, limit: number, totalPages: number) {
    const baseUrl = `${route}?limit=${limit}`;

    this.current = `${baseUrl}&page=${page}`;

    if (page > 1) {
      this.first = `${baseUrl}&page=1`;
      this.previous = `${baseUrl}&page=${page - 1}`;
    }

    if (page < totalPages) {
      this.next = `${baseUrl}&page=${page + 1}`;
      this.last = `${baseUrl}&page=${totalPages}`;
    }
  }
}

export class PaginatedResponseDto<T> {
  @ApiProperty({ description: '항목 배열' })
  items: T[];

  @ApiProperty({ description: '페이지 메타데이터', type: PaginationMetaDto })
  meta: PaginationMetaDto;

  @ApiPropertyOptional({ description: '페이지 링크', type: PaginationLinksDto })
  links?: PaginationLinksDto;

  constructor(items: T[], page: number, limit: number, totalItems: number, route?: string) {
    this.items = items;
    this.meta = new PaginationMetaDto(page, limit, totalItems);

    if (route) {
      this.links = new PaginationLinksDto(route, page, limit, this.meta.totalPages);
    }
  }
}
