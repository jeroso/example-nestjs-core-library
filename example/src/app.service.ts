import { Injectable } from '@nestjs/common';
import { DatabaseService, DatabaseHealthService } from '@example-core/database';

@Injectable()
export class AppService {
  constructor(
    private readonly database: DatabaseService,
    private readonly healthService: DatabaseHealthService,
  ) {}

  getHello(): string {
    return 'Hello World! Simple Database Example is running!';
  }

  async getHealth() {
    const health = await this.healthService.checkHealth();
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: health,
    };
  }
}
