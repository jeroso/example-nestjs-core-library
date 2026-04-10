import { ApiProperty } from '@nestjs/swagger';

export interface MemberResponseDto {
  idx: number;
  memId: string;
  memNickname: string;
  memEmail: string | null;
  memDropYN: string;
  memGrade: string;
  memRegDate: Date;
  memUdtDate: Date;
}

export interface MemberListResponseDto {
  data: MemberResponseDto[];
  count: number;
  limit: number;
}

export interface MemberStatsResponseDto {
  totalMembers: number;
  activeMembers: number;
  recentMembers: number;
  inactiveMembers: number;
}

// Swagger용 클래스
export class MemberResponse {
  @ApiProperty({ description: '회원 인덱스', example: 1 })
  idx: number;

  @ApiProperty({ description: '회원 ID', example: 'user001' })
  memId: string;

  @ApiProperty({ description: '닉네임', example: '홍길동' })
  memNickname: string;

  @ApiProperty({ description: '이메일', example: 'hong@example.com', nullable: true })
  memEmail: string | null;

  @ApiProperty({ description: '탈퇴 여부', example: 'N' })
  memDropYN: string;

  @ApiProperty({ description: '회원 등급', example: 'J' })
  memGrade: string;

  @ApiProperty({ description: '가입일', example: '2024-01-15T00:00:00.000Z' })
  memRegDate: Date;

  @ApiProperty({ description: '수정일', example: '2024-01-15T00:00:00.000Z' })
  memUdtDate: Date;
}

export class MemberListResponse {
  @ApiProperty({ type: [MemberResponse], description: '회원 목록' })
  data: MemberResponse[];

  @ApiProperty({ description: '조회된 회원 수', example: 5 })
  count: number;

  @ApiProperty({ description: '조회 제한 수', example: 10 })
  limit: number;
}

export class MemberStatsResponse {
  @ApiProperty({ description: '전체 회원 수', example: 100 })
  totalMembers: number;

  @ApiProperty({ description: '활성 회원 수', example: 85 })
  activeMembers: number;

  @ApiProperty({ description: '최근 가입 회원 수 (30일)', example: 15 })
  recentMembers: number;

  @ApiProperty({ description: '비활성 회원 수', example: 15 })
  inactiveMembers: number;
}
