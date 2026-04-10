import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '../decorators/public.decorator';
import { AuthResponseDto, UserResponseDto } from '../dto/auth-response.dto';
import { CognitoLoginDto } from '../dto/login.dto';
import { LogoutDto } from '../dto/logout.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { CognitoAuthGuard } from '../guards/cognito-auth.guard';
import { CognitoService } from '../services/cognito.service';

@ApiTags('Cognito 인증')
@Controller('auth/cognito')
export class CognitoAuthController {
  constructor(private readonly cognitoService: CognitoService) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Cognito 로그인' })
  @ApiResponse({
    status: 200,
    description: '로그인 성공',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: '인증 실패',
  })
  async login(@Body() loginDto: CognitoLoginDto): Promise<AuthResponseDto> {
    try {
      const result = await this.cognitoService.login(
        loginDto.username,
        loginDto.password,
        loginDto.clientId,
      );
      return result;
    } catch (error: any) {
      throw new HttpException(
        error.message || '로그인 실패',
        error.status || HttpStatus.UNAUTHORIZED,
      );
    }
  }

  @Post('refresh')
  @Public()
  @ApiOperation({ summary: 'Cognito 토큰 갱신' })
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
      const result = await this.cognitoService.refreshToken(refreshDto.refreshToken);
      return result;
    } catch (error: any) {
      throw new HttpException(
        error.message || '토큰 갱신 실패',
        error.status || HttpStatus.UNAUTHORIZED,
      );
    }
  }

  @Post('logout')
  @UseGuards(CognitoAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cognito 로그아웃' })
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
      const token = logoutDto.refreshToken || req.user?.refreshToken || req.user?.accessToken;
      if (token) {
        await this.cognitoService.logout(token);
      }
      return { message: '로그아웃 성공' };
    } catch (error: any) {
      throw new HttpException(
        error.message || '로그아웃 실패',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('me')
  @UseGuards(CognitoAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cognito 사용자 정보 조회' })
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
      const user: any = await this.cognitoService.getUserInfo(req.user.accessToken);
      return {
        id: user.sub || user['cognito:username'],
        username: user['cognito:username'] || user.username,
        email: user.email || '',
        firstName: user.given_name,
        lastName: user.family_name,
        roles: user['cognito:groups'] || [],
        attributes: user,
      };
    } catch (error: any) {
      throw new HttpException(
        error.message || '사용자 정보 조회 실패',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
