import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';

/**
 * Prisma Service 추상 클래스
 * 실제 PrismaClient는 사용하는 애플리케이션에서 제공해야 함
 */
@Injectable()
export abstract class PrismaService implements OnModuleInit, OnModuleDestroy {
  protected abstract prismaClient: any;

  async onModuleInit() {
    if (this.prismaClient && this.prismaClient.$connect) {
      await this.prismaClient.$connect();
    }
  }

  async onModuleDestroy() {
    if (this.prismaClient && this.prismaClient.$disconnect) {
      await this.prismaClient.$disconnect();
    }
  }

  getPrisma() {
    return this.prismaClient;
  }
}
