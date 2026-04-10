import { Injectable, Inject } from '@nestjs/common';

import { STORAGE_MODULE_OPTIONS } from '../constants';
import { StorageModuleOptions } from '../interfaces/storage.interface';

@Injectable()
export class CdnUtil {
  constructor(@Inject(STORAGE_MODULE_OPTIONS) private readonly options: StorageModuleOptions) {}

  /**
   * CDN URL 생성
   */
  generateUrl(key: string): string {
    const cdnUrl = this.options.s3.cdnUrl;

    if (!cdnUrl) {
      return this.generateS3Url(key);
    }

    return `${cdnUrl}/${key}`;
  }

  /**
   * S3 직접 URL 생성
   */
  generateS3Url(key: string): string {
    const { bucket, region, endpoint } = this.options.s3;

    if (endpoint) {
      return `${endpoint}/${bucket}/${key}`;
    }

    return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
  }

  /**
   * 이미지 최적화 URL 생성 (CloudFront 등)
   */
  generateOptimizedImageUrl(
    key: string,
    options: {
      width?: number;
      height?: number;
      quality?: number;
      format?: string;
    } = {},
  ): string {
    const baseUrl = this.generateUrl(key);
    const params = new URLSearchParams();

    if (options.width) params.append('w', options.width.toString());
    if (options.height) params.append('h', options.height.toString());
    if (options.quality) params.append('q', options.quality.toString());
    if (options.format) params.append('fm', options.format);

    const queryString = params.toString();
    return queryString ? `${baseUrl}?${queryString}` : baseUrl;
  }

  /**
   * 썸네일 URL 생성
   */
  generateThumbnailUrl(key: string, size: 'small' | 'medium' | 'large' = 'medium'): string {
    const sizes = {
      small: { width: 150, height: 150 },
      medium: { width: 300, height: 300 },
      large: { width: 600, height: 600 },
    };

    return this.generateOptimizedImageUrl(key, sizes[size]);
  }

  /**
   * 반응형 이미지 srcset 생성
   */
  generateSrcSet(key: string, widths: number[] = [320, 640, 960, 1280, 1920]): string {
    return widths
      .map((width) => {
        const url = this.generateOptimizedImageUrl(key, { width });
        return `${url} ${width}w`;
      })
      .join(', ');
  }

  /**
   * Picture 엘리먼트용 소스 생성
   */
  generatePictureSources(
    key: string,
    formats: string[] = ['webp', 'jpeg'],
  ): { format: string; srcset: string }[] {
    return formats.map((format) => ({
      format,
      srcset: this.generateSrcSet(key.replace(/\.[^.]+$/, `.${format}`)),
    }));
  }

  /**
   * 보안 URL 생성 (서명된 URL)
   */
  generateSecureUrl(key: string, token: string): string {
    const baseUrl = this.generateUrl(key);
    return `${baseUrl}?token=${token}`;
  }

  /**
   * 캐시 버스팅 URL 생성
   */
  generateCacheBustedUrl(key: string, version?: string): string {
    const baseUrl = this.generateUrl(key);
    const v = version || Date.now().toString();
    return `${baseUrl}?v=${v}`;
  }

  /**
   * 다운로드 URL 생성
   */
  generateDownloadUrl(key: string, filename?: string): string {
    const baseUrl = this.generateUrl(key);
    const params = new URLSearchParams();

    params.append('response-content-disposition', `attachment; filename="${filename || key}"`);

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * 스트리밍 URL 생성 (비디오/오디오)
   */
  generateStreamingUrl(key: string, protocol: 'hls' | 'dash' = 'hls'): string {
    const baseUrl = this.generateUrl(key);

    if (protocol === 'hls') {
      return baseUrl.replace(/\.[^.]+$/, '.m3u8');
    } else {
      return baseUrl.replace(/\.[^.]+$/, '.mpd');
    }
  }

  /**
   * URL에서 키 추출
   */
  extractKeyFromUrl(url: string): string {
    const cdnUrl = this.options.s3.cdnUrl;

    if (cdnUrl && url.startsWith(cdnUrl)) {
      return url.replace(`${cdnUrl}/`, '').split('?')[0];
    }

    // S3 URL 패턴에서 키 추출
    const s3Pattern = /https?:\/\/[^\/]+\/([^?]+)/;
    const match = url.match(s3Pattern);

    if (match) {
      return match[1];
    }

    return url;
  }

  /**
   * 파일 확장자에 따른 Content-Type 반환
   */
  getContentType(filename: string): string {
    const extension = filename.split('.').pop()?.toLowerCase();

    const contentTypes: Record<string, string> = {
      // 이미지
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml',

      // 비디오
      mp4: 'video/mp4',
      mpeg: 'video/mpeg',
      mov: 'video/quicktime',
      avi: 'video/x-msvideo',

      // 오디오
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',

      // 문서
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

      // 기타
      json: 'application/json',
      xml: 'application/xml',
      txt: 'text/plain',
      html: 'text/html',
      css: 'text/css',
      js: 'application/javascript',
    };

    return contentTypes[extension || ''] || 'application/octet-stream';
  }
}
