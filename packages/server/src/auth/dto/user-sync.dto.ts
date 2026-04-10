import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SyncUserInfoDto {
  @ApiProperty({
    description: 'Keycloak 사용자 ID',
    example: 'b6114bfb-5678-44dd-1234-1060e7f27076',
  })
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({
    description: '사용자 성 (또는 전체 이름)',
    example: '홍길동',
  })
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @ApiProperty({
    description: '사용자 이름 (선택사항)',
    example: '',
    required: false,
  })
  @IsString()
  @IsOptional()
  firstName?: string;
}

export class UserSyncResponseDto {
  @ApiProperty({
    description: '동기화 성공 여부',
    example: true,
  })
  success!: boolean;

  @ApiProperty({
    description: '응답 메시지',
    example: 'User synchronized successfully',
  })
  message!: string;
}
