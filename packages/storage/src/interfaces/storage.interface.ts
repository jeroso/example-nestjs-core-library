import { ModuleMetadata } from '@nestjs/common';

export interface S3Config {
  region: string;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
  };
  bucket: string;
  cdnUrl?: string;
  endpoint?: string;
  forcePathStyle?: boolean;
}

export interface StorageModuleOptions {
  s3: S3Config;
  enableController?: boolean;
  controllerPrefix?: string;
  presignedUrl?: {
    uploadTTL?: number;
    downloadTTL?: number;
  };
  imageProcessing?: {
    enabled?: boolean;
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    formats?: string[];
  };
  upload?: {
    maxFileSize?: number;
    allowedMimeTypes?: string[];
    destination?: string;
  };
}

export interface StorageModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  useFactory?: (...args: any[]) => Promise<StorageModuleOptions> | StorageModuleOptions;
  inject?: any[];
}

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  key: string;
  location: string;
  etag: string;
  bucket: string;
}

export interface ImageResizeOptions {
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp' | 'avif';
}

export interface PresignedUrlOptions {
  expiresIn?: number;
  contentType?: string;
}
