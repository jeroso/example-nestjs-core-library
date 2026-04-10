import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { KeycloakService } from '../services/keycloak.service';
import { SyncUserInfoDto, UserSyncResponseDto } from '../dto/user-sync.dto';

@ApiTags('User Sync')
@Controller('auth/user-sync')
export class UserSyncController {
  constructor(private readonly keycloakService: KeycloakService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '사용자 정보 동기화',
    description: 'Keycloak 사용자 이름을 업데이트합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '동기화 성공',
    schema: {
      example: {
        success: true,
        message: 'User synchronized successfully',
      },
    },
  })
  @ApiResponse({ status: 404, description: '사용자를 찾을 수 없음' })
  @ApiResponse({ status: 500, description: '서버 오류' })
  async syncUserInfo(@Body() body: SyncUserInfoDto): Promise<UserSyncResponseDto> {
    await this.keycloakService.updateUser(body.userId, {
      firstName: body.firstName || '',
      lastName: body.lastName,
    });

    return {
      success: true,
      message: 'User synchronized successfully',
    };
  }
}
