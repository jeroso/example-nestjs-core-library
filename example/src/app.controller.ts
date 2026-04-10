import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

import { AppService } from './app.service';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Hello World', description: '기본 인사 메시지를 반환합니다.' })
  @ApiResponse({
    status: 200,
    description: '성공',
    schema: { example: 'Hello World! Simple Database Example is running!' },
  })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOperation({
    summary: '헬스체크',
    description: '애플리케이션과 데이터베이스 상태를 확인합니다.',
  })
  @ApiResponse({
    status: 200,
    description: '헬스체크 성공',
    schema: {
      example: {
        status: 'ok',
        timestamp: '2024-10-29T01:42:38.000Z',
        database: {
          status: 'healthy',
          writer: { connected: true, latency: 5 },
          reader: { connected: true, latency: 3 },
        },
      },
    },
  })
  getHealth() {
    return this.appService.getHealth();
  }
}
