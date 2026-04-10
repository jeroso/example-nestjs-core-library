import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Post,
  Put,
  Param,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiParam, ApiBody } from '@nestjs/swagger';
import { createHash, randomBytes } from 'crypto';

import { Public } from '../decorators/public.decorator';
import { AuthResponseDto, UserResponseDto, ExchangeCodeDto } from '../dto';
import { KeycloakLoginDto } from '../dto/login.dto';
import { LogoutDto } from '../dto/logout.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { KeycloakService } from '../services/keycloak.service';

@ApiTags('Keycloak 인증')
@Controller('auth/keycloak')
export class KeycloakAuthController {
  constructor(private readonly keycloakService: KeycloakService) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Keycloak 로그인' })
  @ApiResponse({
    status: 200,
    description: '로그인 성공',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: '인증 실패',
  })
  async login(@Body() loginDto: KeycloakLoginDto): Promise<AuthResponseDto> {
    try {
      const result = await this.keycloakService.login(
        loginDto.username,
        loginDto.password,
        loginDto.clientId,
        loginDto.realm,
      );
      return result;
    } catch (error: any) {
      throw new HttpException(
        error.message || '로그인 실패',
        error.status || HttpStatus.UNAUTHORIZED,
      );
    }
  }

  @Post('code-exchange')
  @Public()
  @ApiOperation({ summary: 'PKCE Authorization Code 교환' })
  @ApiResponse({
    status: 200,
    description: '토큰 교환 성공',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: '토큰 교환 실패',
  })
  async exchangeCode(@Body() dto: ExchangeCodeDto): Promise<AuthResponseDto> {
    try {
      return await this.keycloakService.exchangeAuthorizationCode(
        dto.code,
        dto.codeVerifier,
        dto.redirectUri,
      );
    } catch (error: any) {
      throw new HttpException(
        error.message || 'Authorization code exchange failed',
        error.status || HttpStatus.UNAUTHORIZED,
      );
    }
  }

  @Post('refresh')
  @Public()
  @ApiOperation({ summary: 'Keycloak 토큰 갱신(공개: 리프레시 토큰 필요)' })
  @ApiResponse({
    status: 200,
    description: '토큰 갱신 성공',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: '토큰 갱신 실패',
  })
  async refresh(@Body() refreshDto: RefreshTokenDto): Promise<AuthResponseDto> {
    try {
      const result = await this.keycloakService.refreshToken(refreshDto.refreshToken);
      return result;
    } catch (error: any) {
      throw new HttpException(
        error.message || '토큰 갱신 실패',
        error.status || HttpStatus.UNAUTHORIZED,
      );
    }
  }

  @Post('logout')
  @ApiOperation({ summary: 'Keycloak 로그아웃' })
  @ApiResponse({
    status: 200,
    description: '로그아웃 성공',
  })
  @ApiResponse({
    status: 401,
    description: '인증 실패',
  })
  async logout(@Body() logoutDto: LogoutDto, @Req() req: any): Promise<{ message: string }> {
    try {
      const token = logoutDto.refreshToken || req.user?.refreshToken;
      if (token) {
        await this.keycloakService.logout(token);
      }
      return { message: '로그아웃 성공' };
    } catch (error: any) {
      throw new HttpException(
        error.message || '로그아웃 실패',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('test-pkce')
  @Public()
  @ApiOperation({ summary: 'PKCE 플로우 테스트용 파라미터 생성 (개발용)' })
  async testPkce() {
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    const redirectUri = 'http://localhost:3000/auth/callback';

    const params = new URLSearchParams({
      client_id: process.env.KEYCLOAK_CLIENT_ID || '',
      redirect_uri: redirectUri,
      response_type: 'code',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    return {
      authUrl: `${process.env.KEYCLOAK_SERVER_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/auth?${params.toString()}`,
      codeVerifier,
      redirectUri,
    };
  }

  @Get('me')
  @ApiOperation({ summary: 'Keycloak 사용자 정보 조회' })
  @ApiResponse({
    status: 200,
    description: '사용자 정보 조회 성공',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: '인증 실패',
  })
  async getProfile(@Req() req: any): Promise<UserResponseDto> {
    try {
      const user: any = await this.keycloakService.getUserInfo(req.user.accessToken);
      return {
        id: user.sub || user.id,
        username: user.preferred_username || user.username,
        email: user.email || '',
        firstName: user.given_name,
        lastName: user.family_name,
        roles: user.roles || [],
        attributes: user.attributes || {},
      };
    } catch (error: any) {
      throw new HttpException(
        error.message || '사용자 정보 조회 실패',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('users/:userId/attributes')
  @Public()
  @ApiOperation({ summary: '사용자 attributes 조회' })
  @ApiParam({ name: 'userId', description: 'Keycloak 사용자 ID' })
  async getUserAttributes(@Param('userId') userId: string) {
    const attributes = await this.keycloakService.getUserAttributes(userId);
    return {
      success: true,
      data: { userId, attributes },
    };
  }

  @Post('users/:userId/attributes')
  @ApiOperation({ summary: '사용자 attributes 추가 (기존 유지)' })
  @ApiParam({ name: 'userId', description: 'Keycloak 사용자 ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        attributes: {
          type: 'object',
          additionalProperties: {
            type: 'array',
            items: { type: 'string' },
          },
          example: {
            staff_id: ['ejlee'],
            role: ['manager'],
          },
        },
      },
    },
  })
  async addUserAttributes(
    @Param('userId') userId: string,
    @Body() body: { attributes: Record<string, string[]> },
  ) {
    await this.keycloakService.upsertUserAttributes(userId, body.attributes);
    return {
      success: true,
      message: `사용자 ${userId}의 attributes가 추가되었습니다`,
    };
  }

  @Put('users/:userId/attributes/:attributeName')
  @ApiOperation({ summary: '특정 attribute 수정' })
  @ApiParam({ name: 'userId', description: 'Keycloak 사용자 ID' })
  @ApiParam({ name: 'attributeName', description: 'Attribute 이름' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        value: {
          type: 'array',
          items: { type: 'string' },
          example: ['ejlee'],
        },
      },
    },
  })
  async updateSingleAttribute(
    @Param('userId') userId: string,
    @Param('attributeName') attributeName: string,
    @Body() body: { value: string[] },
  ) {
    await this.keycloakService.updateAttribute(userId, attributeName, body.value);
    return {
      success: true,
      message: `사용자 ${userId}의 ${attributeName} attribute가 수정되었습니다`,
    };
  }
}
