import { Injectable } from '@nestjs/common';

import { DatabaseService } from './database.service';
import { DatabaseReaderService } from './database-reader.service';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  writer: {
    connected: boolean;
    latency?: number;
    error?: string;
  };
  reader?: {
    connected: boolean;
    latency?: number;
    error?: string;
  };
}

/**
 * Database 헬스 체크 서비스
 */
@Injectable()
export class DatabaseHealthService {
  constructor(
    private prisma: DatabaseService,
    private reader?: DatabaseReaderService,
  ) {}

  /**
   * 전체 헬스 체크
   */
  async checkHealth(): Promise<HealthCheckResult> {
    const result: HealthCheckResult = {
      status: 'healthy',
      writer: {
        connected: false,
      },
    };

    // Writer 체크
    const writerStart = Date.now();
    try {
      const writer = this.prisma as any;
      if (writer.$queryRaw) {
        await writer.$queryRaw`SELECT 1`;
        result.writer.connected = true;
        result.writer.latency = Date.now() - writerStart;
      }
    } catch (error: any) {
      result.status = 'unhealthy';
      result.writer.error = error instanceof Error ? error.message : String(error);
    }

    // Reader 체크 (있는 경우)
    if (this.reader) {
      const readerStart = Date.now();
      result.reader = {
        connected: false,
      };

      try {
        const reader = this.reader as any;
        if (reader.$queryRaw) {
          await reader.$queryRaw`SELECT 1`;
          result.reader.connected = true;
          result.reader.latency = Date.now() - readerStart;
        }
      } catch (error: any) {
        result.status = 'unhealthy';
        result.reader.error = error instanceof Error ? error.message : String(error);
      }
    }

    return result;
  }

  /**
   * Writer 헬스 체크
   */
  async checkWriter(): Promise<boolean> {
    try {
      const writer = this.prisma as any;
      if (writer.$queryRaw) {
        await writer.$queryRaw`SELECT 1`;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Reader 헬스 체크
   */
  async checkReader(): Promise<boolean> {
    if (!this.reader) {
      return false;
    }

    try {
      const reader = this.reader as any;
      if (reader.$queryRaw) {
        await reader.$queryRaw`SELECT 1`;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * 연결 재시도
   */
  async reconnect(target: 'writer' | 'reader' | 'all' = 'all'): Promise<void> {
    if (target === 'writer' || target === 'all') {
      const writer = this.prisma as any;
      if (writer.$disconnect) await writer.$disconnect();
      if (writer.$connect) await writer.$connect();
    }

    if ((target === 'reader' || target === 'all') && this.reader) {
      const reader = this.reader as any;
      if (reader.$disconnect) await reader.$disconnect();
      if (reader.$connect) await reader.$connect();
    }
  }
}
