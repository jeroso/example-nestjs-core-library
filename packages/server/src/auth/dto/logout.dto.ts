import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

/**
 * 로그아웃 DTO
 * - Keycloak: refresh token으로 로그아웃
 * - Cognito: refresh token 또는 access token으로 로그아웃 (refresh token 권장)
 */
export class LogoutDto {
  @ApiProperty({
    description: '리프레시 토큰',
    required: false,
  })
  @IsString()
  @IsOptional()
  refreshToken?: string;
}
