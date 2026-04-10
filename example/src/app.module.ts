import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from '@example-core/logger';
import { DatabaseModule } from '@example-core/database';
import { CacheModule } from '@example-core/cache';
import { ValidationModule } from '@example-core/validation';
import { StorageModule } from '@example-core/storage';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MembersModule } from './modules/members/members.module';
import { SalaryModule } from './modules/salary/salary.module';
import { ValidationTestModule } from './modules/validation-test/validation-test.module';
import { NaverWorksTestModule } from './modules/naver-works/naver-works-test.module';
import { CryptoTestModule } from './modules/crypto-test/crypto-test.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      cache: true,
    }),
    LoggerModule.forRoot({
      level: process.env.NODE_ENV === 'local' ? 'trace' : 'info',
      buffer: {
        enabled: process.env.NODE_ENV !== 'local',
        minLength: 4096, // 4KB 버퍼
        flushInterval: 1000, // 1초마다 자동 플러시
      },
    }),
    DatabaseModule.forRoot({
      isGlobal: true,
      enableReader: true,
      writerUrl: process.env.DATABASE_URL,
      readerUrl: process.env.DATABASE_READER_URL,
    }),

    CacheModule.forRoot({
      redis: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB),
      },
      ttl: parseInt(process.env.CACHE_TTL),
      keyPrefix: 'example',
      namespace: process.env.NODE_ENV,
      enableCompression: true,
      compressionThreshold: 10240, // 10KB 이상일 때만 압축
      connectTimeout: 2000, // Redis 연결 타임아웃 (ms)
      commandTimeout: 500, // Redis 명령 타임아웃 (ms)
    }),
    ValidationModule,
    StorageModule.forRoot({
      s3: {
        bucket: process.env.AWS_S3_BUCKET_NAME,
        region: process.env.AWS_S3_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      },
      enableController: true, // 기본 제공 컨트롤러 활성화
      controllerPrefix: 'storage', // /storage 경로에 마운트
      presignedUrl: {
        uploadTTL: 3600, // 업로드 URL 유효시간: 1시간
        downloadTTL: 7200, // 다운로드 URL 유효시간: 2시간
      },
      upload: {
        maxFileSize: 10 * 1024 * 1024, // 10MB
        allowedMimeTypes: [
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'application/pdf',
          'text/plain',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
      },
      imageProcessing: {
        // 서버에서 이미지 처리하는건 지양하지만, 일단 기능 구현은 함
        enabled: process.env.ENABLE_IMAGE_PROCESSING === 'true',
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 90,
        formats: ['jpeg', 'png', 'webp'],
      },
    }),
    MembersModule,
    SalaryModule,
    ValidationTestModule,
    NaverWorksTestModule,
    CryptoTestModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
