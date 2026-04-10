import { Readable } from 'stream';
import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  CopyObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { STORAGE_MODULE_OPTIONS } from '../constants';
import { S3Config, PresignedUrlOptions } from '../interfaces/storage.interface';
import { StorageModuleOptions } from '../interfaces/storage.interface';

@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;
  private readonly config: S3Config;

  constructor(
    private readonly logger: LoggerService,
    @Inject(STORAGE_MODULE_OPTIONS) private readonly options: StorageModuleOptions,
  ) {
    this.logger.setContext('S3Service');
    this.config = options.s3;
    this.s3Client = new S3Client({
      region: this.config.region,
      credentials: this.config.credentials,
      endpoint: this.config.endpoint,
      forcePathStyle: this.config.forcePathStyle,
    });
  }

  /**
   * S3에 파일 업로드
   */
  async upload(
    key: string,
    body: Buffer | Uint8Array | string | Readable,
    contentType?: string,
    metadata?: Record<string, string>,
  ): Promise<{ key: string; etag: string; location: string }> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        Metadata: metadata,
      });

      const result = await this.s3Client.send(command);
      const location = this.getPublicUrl(key);

      this.logger.info(`파일 업로드 성공: ${key}`);

      return {
        key,
        etag: result.ETag || '',
        location,
      };
    } catch (error: any) {
      this.logger.error(`파일 업로드 실패: ${key}`, error);
      throw error;
    }
  }

  /**
   * S3에서 파일 다운로드
   */
  async download(key: string): Promise<Buffer> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      });

      const result = await this.s3Client.send(command);
      const stream = result.Body as Readable;

      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk));
      }

      this.logger.info(`파일 다운로드 성공: ${key}`);
      return Buffer.concat(chunks);
    } catch (error: any) {
      this.logger.error(`파일 다운로드 실패: ${key}`, error);
      throw error;
    }
  }

  /**
   * S3에서 파일 삭제
   */
  async delete(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      });

      await this.s3Client.send(command);
      this.logger.info(`파일 삭제 성공: ${key}`);
    } catch (error: any) {
      this.logger.error(`파일 삭제 실패: ${key}`, error);
      throw error;
    }
  }

  /**
   * 여러 파일 일괄 삭제
   */
  async deleteMany(keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    try {
      const command = new DeleteObjectsCommand({
        Bucket: this.config.bucket,
        Delete: {
          Objects: keys.map((key) => ({ Key: key })),
        },
      });

      await this.s3Client.send(command);
      this.logger.info(`${keys.length}개 파일 삭제 성공`);
    } catch (error: any) {
      this.logger.error('파일 일괄 삭제 실패', error);
      throw error;
    }
  }

  /**
   * 파일 존재 여부 확인
   */
  async exists(key: string): Promise<boolean> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      });

      await this.s3Client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 파일 메타데이터 조회
   */
  async getMetadata(key: string): Promise<{
    contentType?: string;
    contentLength?: number;
    lastModified?: Date;
    etag?: string;
    metadata?: Record<string, string>;
  }> {
    try {
      const command = new HeadObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      });

      const result = await this.s3Client.send(command);

      return {
        contentType: result.ContentType,
        contentLength: result.ContentLength,
        lastModified: result.LastModified,
        etag: result.ETag,
        metadata: result.Metadata,
      };
    } catch (error: any) {
      this.logger.error(`메타데이터 조회 실패: ${key}`, error);
      throw error;
    }
  }

  /**
   * 파일 목록 조회
   */
  async list(
    prefix?: string,
    maxKeys: number = 1000,
  ): Promise<{ key: string; size: number; lastModified: Date }[]> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.config.bucket,
        Prefix: prefix,
        MaxKeys: maxKeys,
      });

      const result = await this.s3Client.send(command);

      return (result.Contents || []).map((item) => ({
        key: item.Key || '',
        size: item.Size || 0,
        lastModified: item.LastModified || new Date(),
      }));
    } catch (error: any) {
      this.logger.error('파일 목록 조회 실패', error);
      throw error;
    }
  }

  /**
   * 파일 복사
   */
  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    try {
      const command = new CopyObjectCommand({
        Bucket: this.config.bucket,
        CopySource: `${this.config.bucket}/${sourceKey}`,
        Key: destinationKey,
      });

      await this.s3Client.send(command);
      this.logger.info(`파일 복사 성공: ${sourceKey} -> ${destinationKey}`);
    } catch (error: any) {
      this.logger.error(`파일 복사 실패: ${sourceKey}`, error);
      throw error;
    }
  }

  /**
   * Presigned URL 생성 (업로드용)
   */
  async getPresignedUploadUrl(key: string, options: PresignedUrlOptions = {}): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        ContentType: options.contentType,
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: options.expiresIn || this.options.presignedUrl?.uploadTTL || 3600,
      });

      return url;
    } catch (error: any) {
      this.logger.error(`Presigned URL 생성 실패: ${key}`, error);
      throw error;
    }
  }

  /**
   * Presigned URL 생성 (다운로드용)
   */
  async getPresignedDownloadUrl(key: string, options: PresignedUrlOptions = {}): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: options.expiresIn || this.options.presignedUrl?.downloadTTL || 3600,
      });

      return url;
    } catch (error: any) {
      this.logger.error(`Presigned URL 생성 실패: ${key}`, error);
      throw error;
    }
  }

  /**
   * 공개 URL 생성
   */
  getPublicUrl(key: string): string {
    if (this.config.cdnUrl) {
      return `${this.config.cdnUrl}/${key}`;
    }

    if (this.config.endpoint) {
      return `${this.config.endpoint}/${this.config.bucket}/${key}`;
    }

    return `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${key}`;
  }
}
