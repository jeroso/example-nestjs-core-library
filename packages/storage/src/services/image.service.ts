import { Injectable, Inject } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';
import sharp from 'sharp';

import { STORAGE_MODULE_OPTIONS } from '../constants';
import { ImageResizeOptions, StorageModuleOptions } from '../interfaces/storage.interface';
import { S3Service } from './s3.service';

@Injectable()
export class ImageService {
  constructor(
    private readonly logger: LoggerService,
    private readonly s3Service: S3Service,
    @Inject(STORAGE_MODULE_OPTIONS) private readonly options: StorageModuleOptions,
  ) {
    this.logger.setContext('ImageService');
  }

  /**
   * 이미지 리사이징
   */
  async resize(buffer: Buffer, options: ImageResizeOptions = {}): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }

      let sharpInstance = sharp(buffer);

      // 리사이징
      if (options.width || options.height) {
        const width =
          options.width && options.width <= (config.maxWidth || 4096) ? options.width : undefined;
        const height =
          options.height && options.height <= (config.maxHeight || 4096)
            ? options.height
            : undefined;

        sharpInstance = sharpInstance.resize(width, height, {
          fit: options.fit || 'inside',
          withoutEnlargement: true,
        });
      }

      // 포맷 변환
      if (options.format) {
        const quality = options.quality || config.quality || 80;

        switch (options.format) {
          case 'jpeg':
            sharpInstance = sharpInstance.jpeg({ quality, progressive: true });
            break;
          case 'png':
            sharpInstance = sharpInstance.png({ quality, compressionLevel: 9 });
            break;
          case 'webp':
            sharpInstance = sharpInstance.webp({ quality });
            break;
          case 'avif':
            sharpInstance = sharpInstance.avif({ quality });
            break;
        }
      }

      const result = await sharpInstance.toBuffer();
      this.logger.info('이미지 리사이징 완료');

      return result;
    } catch (error: any) {
      this.logger.error('이미지 리사이징 실패', error);
      throw error;
    }
  }

  /**
   * 썸네일 생성
   */
  async createThumbnail(
    buffer: Buffer,
    width: number = 200,
    height: number = 200,
  ): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }
      const thumbnail = await sharp(buffer)
        .resize(width, height, {
          fit: 'cover',
          position: 'center',
        })
        .jpeg({ quality: 80, progressive: true })
        .toBuffer();

      this.logger.info('썸네일 생성 완료');
      return thumbnail;
    } catch (error: any) {
      this.logger.error('썸네일 생성 실패', error);
      throw error;
    }
  }

  /**
   * 이미지 메타데이터 추출
   */
  async getMetadata(buffer: Buffer): Promise<sharp.Metadata> {
    try {
      const metadata = await sharp(buffer).metadata();
      return metadata;
    } catch (error: any) {
      this.logger.error('메타데이터 추출 실패', error);
      throw error;
    }
  }

  /**
   * 이미지 최적화
   */
  async optimize(buffer: Buffer, format?: string): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }

      const metadata = await this.getMetadata(buffer);
      const targetFormat = format || this.getOptimalFormat(metadata.format);

      let sharpInstance = sharp(buffer);

      // EXIF 데이터 제거 및 자동 회전
      sharpInstance = sharpInstance.rotate();

      // 포맷별 최적화
      switch (targetFormat) {
        case 'jpeg':
        case 'jpg':
          sharpInstance = sharpInstance.jpeg({
            quality: 85,
            progressive: true,
            mozjpeg: true,
          });
          break;
        case 'png':
          sharpInstance = sharpInstance.png({
            compressionLevel: 9,
            palette: true,
          });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({
            quality: 85,
            effort: 6,
          });
          break;
        case 'avif':
          sharpInstance = sharpInstance.avif({
            quality: 85,
            effort: 6,
          });
          break;
      }

      const optimized = await sharpInstance.toBuffer();

      const originalSize = buffer.length;
      const optimizedSize = optimized.length;
      const reduction = (((originalSize - optimizedSize) / originalSize) * 100).toFixed(2);

      this.logger.info(`이미지 최적화 완료: ${reduction}% 감소`);

      return optimized;
    } catch (error: any) {
      this.logger.error('이미지 최적화 실패', error);
      throw error;
    }
  }

  /**
   * 워터마크 추가
   */
  async addWatermark(
    imageBuffer: Buffer,
    watermarkBuffer: Buffer,
    position: 'center' | 'southeast' | 'southwest' | 'northeast' | 'northwest' = 'southeast',
  ): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return imageBuffer;
      }
      const image = sharp(imageBuffer);
      const watermark = sharp(watermarkBuffer);

      const imageMetadata = await image.metadata();

      // 워터마크 크기 조정 (이미지의 10%)
      const watermarkWidth = Math.floor((imageMetadata.width || 800) * 0.1);
      const resizedWatermark = await watermark.resize(watermarkWidth).toBuffer();

      // 위치별 좌표 계산
      const gravity = this.getGravity(position);

      const result = await image
        .composite([
          {
            input: resizedWatermark,
            gravity,
          },
        ])
        .toBuffer();

      this.logger.info('워터마크 추가 완료');
      return result;
    } catch (error: any) {
      this.logger.error('워터마크 추가 실패', error);
      throw error;
    }
  }

  /**
   * 이미지 크롭
   */
  async crop(
    buffer: Buffer,
    left: number,
    top: number,
    width: number,
    height: number,
  ): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }
      const cropped = await sharp(buffer).extract({ left, top, width, height }).toBuffer();

      this.logger.info('이미지 크롭 완료');
      return cropped;
    } catch (error: any) {
      this.logger.error('이미지 크롭 실패', error);
      throw error;
    }
  }

  /**
   * 이미지 회전
   */
  async rotate(buffer: Buffer, angle: number): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }
      const rotated = await sharp(buffer).rotate(angle).toBuffer();

      this.logger.info(`이미지 ${angle}도 회전 완료`);
      return rotated;
    } catch (error: any) {
      this.logger.error('이미지 회전 실패', error);
      throw error;
    }
  }

  /**
   * 이미지 흑백 변환
   */
  async toGrayscale(buffer: Buffer): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }
      const grayscale = await sharp(buffer).grayscale().toBuffer();

      this.logger.info('흑백 변환 완료');
      return grayscale;
    } catch (error: any) {
      this.logger.error('흑백 변환 실패', error);
      throw error;
    }
  }

  /**
   * 이미지 블러 처리
   */
  async blur(buffer: Buffer, sigma: number = 5): Promise<Buffer> {
    try {
      const config = this.options.imageProcessing || {};

      // 이미지 처리가 비활성화되어 있으면 원본 반환
      if (config.enabled === false) {
        this.logger.info('이미지 처리가 비활성화되어 있습니다. 원본 이미지를 반환합니다.');
        return buffer;
      }
      const blurred = await sharp(buffer).blur(sigma).toBuffer();

      this.logger.info('블러 처리 완료');
      return blurred;
    } catch (error: any) {
      this.logger.error('블러 처리 실패', error);
      throw error;
    }
  }

  /**
   * S3에 리사이징된 이미지 업로드
   */
  async uploadResizedImage(
    buffer: Buffer,
    key: string,
    options: ImageResizeOptions = {},
  ): Promise<{ key: string; location: string }> {
    try {
      const resized = await this.resize(buffer, options);
      const contentType = this.getContentType(options.format || 'jpeg');

      const result = await this.s3Service.upload(key, resized, contentType);

      return {
        key: result.key,
        location: result.location,
      };
    } catch (error: any) {
      this.logger.error('리사이징 이미지 업로드 실패', error);
      throw error;
    }
  }

  /**
   * 여러 크기의 이미지 생성 및 업로드
   */
  async generateResponsiveImages(
    buffer: Buffer,
    baseKey: string,
    sizes: { suffix: string; width?: number; height?: number }[],
  ): Promise<{ suffix: string; key: string; location: string }[]> {
    const results = [];

    for (const size of sizes) {
      const key = this.generateKey(baseKey, size.suffix);
      const resized = await this.resize(buffer, {
        width: size.width,
        height: size.height,
        format: 'webp',
      });

      const result = await this.s3Service.upload(key, resized, 'image/webp');

      results.push({
        suffix: size.suffix,
        key: result.key,
        location: result.location,
      });
    }

    this.logger.info(`${sizes.length}개 반응형 이미지 생성 완료`);
    return results;
  }

  private getOptimalFormat(currentFormat?: string): string {
    const supportedFormats = this.options.imageProcessing?.formats || ['webp', 'jpeg'];

    if (currentFormat === 'png' && supportedFormats.includes('png')) {
      return 'png';
    }

    if (supportedFormats.includes('webp')) {
      return 'webp';
    }

    return 'jpeg';
  }

  private getContentType(format: string): string {
    const contentTypes: Record<string, string> = {
      jpeg: 'image/jpeg',
      jpg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      avif: 'image/avif',
    };

    return contentTypes[format] || 'image/jpeg';
  }

  private generateKey(baseKey: string, suffix: string): string {
    const parts = baseKey.split('.');
    const extension = parts.pop();
    const name = parts.join('.');
    return `${name}_${suffix}.${extension}`;
  }

  private getGravity(position: string): string {
    const gravityMap: Record<string, string> = {
      center: 'center',
      southeast: 'southeast',
      southwest: 'southwest',
      northeast: 'northeast',
      northwest: 'northwest',
    };

    return gravityMap[position] || 'southeast';
  }
}
