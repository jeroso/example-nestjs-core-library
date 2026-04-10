import { BadRequestException } from '@nestjs/common';

export interface FileValidationOptions {
  maxSize?: number;
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
  required?: boolean;
}

export class FileValidator {
  /**
   * 파일 유효성 검사
   */
  static validate(
    file: Express.Multer.File | undefined,
    options: FileValidationOptions = {},
  ): void {
    // 필수 파일 체크
    if (options.required && !file) {
      throw new BadRequestException('파일이 필요합니다.');
    }

    if (!file) {
      return;
    }

    // 파일 크기 검사
    if (options.maxSize && file.size > options.maxSize) {
      const maxSizeMB = (options.maxSize / (1024 * 1024)).toFixed(2);
      throw new BadRequestException(`파일 크기는 ${maxSizeMB}MB를 초과할 수 없습니다.`);
    }

    // MIME 타입 검사
    if (options.allowedMimeTypes && options.allowedMimeTypes.length > 0) {
      if (!options.allowedMimeTypes.includes(file.mimetype)) {
        throw new BadRequestException(
          `허용되지 않는 파일 형식입니다. 허용된 형식: ${options.allowedMimeTypes.join(', ')}`,
        );
      }
    }

    // 확장자 검사
    if (options.allowedExtensions && options.allowedExtensions.length > 0) {
      const extension = file.originalname.split('.').pop()?.toLowerCase();
      if (!extension || !options.allowedExtensions.includes(extension)) {
        throw new BadRequestException(
          `허용되지 않는 파일 확장자입니다. 허용된 확장자: ${options.allowedExtensions.join(', ')}`,
        );
      }
    }
  }

  /**
   * 여러 파일 유효성 검사
   */
  static validateMultiple(
    files: Express.Multer.File[] | undefined,
    options: FileValidationOptions & { minFiles?: number; maxFiles?: number } = {},
  ): void {
    // 필수 파일 체크
    if (options.required && (!files || files.length === 0)) {
      throw new BadRequestException('최소 1개 이상의 파일이 필요합니다.');
    }

    if (!files || files.length === 0) {
      return;
    }

    // 파일 개수 검사
    if (options.minFiles && files.length < options.minFiles) {
      throw new BadRequestException(`최소 ${options.minFiles}개의 파일이 필요합니다.`);
    }

    if (options.maxFiles && files.length > options.maxFiles) {
      throw new BadRequestException(`최대 ${options.maxFiles}개의 파일만 업로드할 수 있습니다.`);
    }

    // 각 파일 유효성 검사
    files.forEach((file, index) => {
      try {
        this.validate(file, options);
      } catch (error: any) {
        throw new BadRequestException(`파일 ${index + 1}: ${error.message}`);
      }
    });
  }

  /**
   * 이미지 파일 검증
   */
  static validateImage(
    file: Express.Multer.File | undefined,
    options: Omit<FileValidationOptions, 'allowedMimeTypes' | 'allowedExtensions'> = {},
  ): void {
    this.validate(file, {
      ...options,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      allowedExtensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    });
  }

  /**
   * 문서 파일 검증
   */
  static validateDocument(
    file: Express.Multer.File | undefined,
    options: Omit<FileValidationOptions, 'allowedMimeTypes' | 'allowedExtensions'> = {},
  ): void {
    this.validate(file, {
      ...options,
      allowedMimeTypes: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ],
      allowedExtensions: ['pdf', 'doc', 'docx', 'xls', 'xlsx'],
    });
  }

  /**
   * 비디오 파일 검증
   */
  static validateVideo(
    file: Express.Multer.File | undefined,
    options: Omit<FileValidationOptions, 'allowedMimeTypes' | 'allowedExtensions'> = {},
  ): void {
    this.validate(file, {
      ...options,
      allowedMimeTypes: ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo'],
      allowedExtensions: ['mp4', 'mpeg', 'mov', 'avi'],
    });
  }

  /**
   * 오디오 파일 검증
   */
  static validateAudio(
    file: Express.Multer.File | undefined,
    options: Omit<FileValidationOptions, 'allowedMimeTypes' | 'allowedExtensions'> = {},
  ): void {
    this.validate(file, {
      ...options,
      allowedMimeTypes: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'],
      allowedExtensions: ['mp3', 'wav', 'ogg', 'm4a'],
    });
  }

  /**
   * 압축 파일 검증
   */
  static validateArchive(
    file: Express.Multer.File | undefined,
    options: Omit<FileValidationOptions, 'allowedMimeTypes' | 'allowedExtensions'> = {},
  ): void {
    this.validate(file, {
      ...options,
      allowedMimeTypes: [
        'application/zip',
        'application/x-rar-compressed',
        'application/x-tar',
        'application/gzip',
      ],
      allowedExtensions: ['zip', 'rar', 'tar', 'gz'],
    });
  }
}

/**
 * 파일 크기 상수
 */
export const FILE_SIZE = {
  KB: 1024,
  MB: 1024 * 1024,
  GB: 1024 * 1024 * 1024,
} as const;

/**
 * 일반적인 MIME 타입
 */
export const MIME_TYPES = {
  // 이미지
  JPEG: 'image/jpeg',
  PNG: 'image/png',
  GIF: 'image/gif',
  WEBP: 'image/webp',
  SVG: 'image/svg+xml',

  // 문서
  PDF: 'application/pdf',
  DOC: 'application/msword',
  DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  XLS: 'application/vnd.ms-excel',
  XLSX: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  PPT: 'application/vnd.ms-powerpoint',
  PPTX: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',

  // 비디오
  MP4: 'video/mp4',
  MPEG: 'video/mpeg',
  MOV: 'video/quicktime',
  AVI: 'video/x-msvideo',

  // 오디오
  MP3: 'audio/mpeg',
  WAV: 'audio/wav',
  OGG: 'audio/ogg',
  M4A: 'audio/mp4',

  // 압축
  ZIP: 'application/zip',
  RAR: 'application/x-rar-compressed',
  TAR: 'application/x-tar',
  GZIP: 'application/gzip',

  // 텍스트
  TEXT: 'text/plain',
  CSV: 'text/csv',
  JSON: 'application/json',
  XML: 'application/xml',
} as const;
