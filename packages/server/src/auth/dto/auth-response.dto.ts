import { ApiProperty } from '@nestjs/swagger';

export class AuthResponseDto {
  @ApiProperty({
    description: '액세스 토큰',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken!: string;

  @ApiProperty({
    description: '리프레시 토큰',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  refreshToken!: string;

  @ApiProperty({
    description: '토큰 타입',
    example: 'Bearer',
  })
  tokenType!: string;

  @ApiProperty({
    description: '액세스 토큰 만료 시간 (초)',
    example: 3600,
  })
  expiresIn!: number;

  @ApiProperty({
    description: 'ID 토큰 (선택)',
    required: false,
  })
  idToken?: string;
}

export class UserResponseDto {
  @ApiProperty({
    description: '사용자 ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id!: string;

  @ApiProperty({
    description: '사용자명',
    example: 'john.doe',
  })
  username!: string;

  @ApiProperty({
    description: '이메일',
    example: 'john.doe@example.com',
  })
  email!: string;

  @ApiProperty({
    description: '이름',
    required: false,
  })
  firstName?: string;

  @ApiProperty({
    description: '성',
    required: false,
  })
  lastName?: string;

  @ApiProperty({
    description: '사용자 역할',
    type: [String],
    example: ['user', 'admin'],
  })
  roles!: string[];

  @ApiProperty({
    description: '사용자 속성',
    type: Object,
    required: false,
  })
  attributes?: Record<string, any>;
}
