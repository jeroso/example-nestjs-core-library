import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min, Max } from 'class-validator';

export class PaginationQueryDto {
  @ApiPropertyOptional({
    description: '페이지 번호',
    minimum: 1,
    default: 1,
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page: number = 1;

  @ApiPropertyOptional({
    description: '페이지당 항목 수',
    minimum: 1,
    maximum: 100,
    default: 10,
    example: 10,
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit: number = 10;

  get skip(): number {
    return (this.page - 1) * this.limit;
  }
}

export class SortQueryDto {
  @ApiPropertyOptional({
    description: '정렬 필드',
    example: 'createdAt',
  })
  @IsOptional()
  sortBy?: string;

  @ApiPropertyOptional({
    description: '정렬 순서',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
    example: 'DESC',
  })
  @IsOptional()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

export class PaginationWithSortDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: '정렬 필드',
    example: 'createdAt',
  })
  @IsOptional()
  sortBy?: string;

  @ApiPropertyOptional({
    description: '정렬 순서',
    enum: ['ASC', 'DESC'],
    default: 'DESC',
    example: 'DESC',
  })
  @IsOptional()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

export class SearchQueryDto extends PaginationWithSortDto {
  @ApiPropertyOptional({
    description: '검색어',
    example: '검색 키워드',
  })
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({
    description: '검색 필드 (쉼표로 구분)',
    example: 'title,content',
  })
  @IsOptional()
  searchFields?: string;

  get searchFieldsArray(): string[] {
    return this.searchFields ? this.searchFields.split(',').map((f) => f.trim()) : [];
  }
}
