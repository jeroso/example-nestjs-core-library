import { randomUUID } from 'crypto';
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  PayloadTooLargeException,
  Inject,
} from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import multer from 'multer';
import multerS3 from 'multer-s3';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { STORAGE_MODULE_OPTIONS } from '../constants';
import { StorageModuleOptions } from '../interfaces/storage.interface';

export interface FileUploadOptions {
  fieldName?: string;
  maxFileSize?: number;
  allowedMimeTypes?: string[];
  destination?: string;
  generateKey?: (req: any, file: Express.Multer.File) => string;
}

@Injectable()
export class FileUploadInterceptor implements NestInterceptor {
  private readonly s3Client: S3Client;
  private readonly defaultOptions: FileUploadOptions;

  constructor(
    @Inject(STORAGE_MODULE_OPTIONS) private readonly moduleOptions: StorageModuleOptions,
    private readonly options: FileUploadOptions = {},
  ) {
    this.s3Client = new S3Client({
      region: moduleOptions.s3.region,
      credentials: moduleOptions.s3.credentials,
      endpoint: moduleOptions.s3.endpoint,
      forcePathStyle: moduleOptions.s3.forcePathStyle,
    });

    this.defaultOptions = {
      fieldName: 'file',
      maxFileSize: moduleOptions.upload?.maxFileSize || 10 * 1024 * 1024, // 10MB
      allowedMimeTypes: moduleOptions.upload?.allowedMimeTypes || [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
      ],
      destination: moduleOptions.upload?.destination || 'uploads',
      ...options,
    };
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();

    return new Observable((observer) => {
      const upload = this.createMulterUpload();

      upload.single(this.defaultOptions.fieldName!)(request, {} as any, (error: any) => {
        if (error) {
          if (error.code === 'LIMIT_FILE_SIZE') {
            observer.error(new PayloadTooLargeException('파일 크기가 너무 큽니다.'));
          } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
            observer.error(new BadRequestException('예상치 못한 필드명입니다.'));
          } else {
            observer.error(new BadRequestException(error.message));
          }
          return;
        }

        if (!request.file) {
          observer.error(new BadRequestException('파일이 업로드되지 않았습니다.'));
          return;
        }

        next
          .handle()
          .pipe(
            map((data) => ({
              ...data,
              file: {
                key: request.file.key,
                location: request.file.location,
                size: request.file.size,
                mimetype: request.file.mimetype,
                originalname: request.file.originalname,
              },
            })),
          )
          .subscribe({
            next: (value) => observer.next(value),
            error: (err) => observer.error(err),
            complete: () => observer.complete(),
          });
      });
    });
  }

  private createMulterUpload() {
    return multer({
      storage: multerS3({
        s3: this.s3Client as any,
        bucket: this.moduleOptions.s3.bucket,
        acl: 'public-read',
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: (req: any, file: Express.Multer.File, cb: any) => {
          if (this.defaultOptions.generateKey) {
            const key = this.defaultOptions.generateKey(req, file);
            cb(null, key);
          } else {
            const key = this.generateDefaultKey(file);
            cb(null, key);
          }
        },
      }),
      limits: {
        fileSize: this.defaultOptions.maxFileSize,
      },
      fileFilter: (req: any, file: Express.Multer.File, cb: any) => {
        if (this.validateFile(file)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('허용되지 않는 파일 형식입니다.'));
        }
      },
    });
  }

  private generateDefaultKey(file: Express.Multer.File): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const uuid = randomUUID();
    const extension = file.originalname.split('.').pop();

    return `${this.defaultOptions.destination}/${year}/${month}/${day}/${uuid}.${extension}`;
  }

  private validateFile(file: Express.Multer.File): boolean {
    if (
      !this.defaultOptions.allowedMimeTypes ||
      this.defaultOptions.allowedMimeTypes.length === 0
    ) {
      return true;
    }

    return this.defaultOptions.allowedMimeTypes.includes(file.mimetype);
  }
}

/**
 * 여러 파일 업로드 인터셉터
 */
@Injectable()
export class MultiFileUploadInterceptor implements NestInterceptor {
  private readonly s3Client: S3Client;
  private readonly defaultOptions: FileUploadOptions & { maxFiles?: number };

  constructor(
    @Inject(STORAGE_MODULE_OPTIONS) private readonly moduleOptions: StorageModuleOptions,
    private readonly options: FileUploadOptions & { maxFiles?: number } = {},
  ) {
    this.s3Client = new S3Client({
      region: moduleOptions.s3.region,
      credentials: moduleOptions.s3.credentials,
      endpoint: moduleOptions.s3.endpoint,
      forcePathStyle: moduleOptions.s3.forcePathStyle,
    });

    this.defaultOptions = {
      fieldName: 'files',
      maxFiles: 10,
      maxFileSize: moduleOptions.upload?.maxFileSize || 10 * 1024 * 1024,
      allowedMimeTypes: moduleOptions.upload?.allowedMimeTypes || [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
      ],
      destination: moduleOptions.upload?.destination || 'uploads',
      ...options,
    };
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();

    return new Observable((observer) => {
      const upload = this.createMulterUpload();

      upload.array(this.defaultOptions.fieldName!, this.defaultOptions.maxFiles)(
        request,
        {} as any,
        (error: any) => {
          if (error) {
            if (error.code === 'LIMIT_FILE_SIZE') {
              observer.error(new PayloadTooLargeException('파일 크기가 너무 큽니다.'));
            } else if (error.code === 'LIMIT_FILE_COUNT') {
              observer.error(new BadRequestException('파일 개수가 너무 많습니다.'));
            } else {
              observer.error(new BadRequestException(error.message));
            }
            return;
          }

          if (!request.files || request.files.length === 0) {
            observer.error(new BadRequestException('파일이 업로드되지 않았습니다.'));
            return;
          }

          next
            .handle()
            .pipe(
              map((data) => ({
                ...data,
                files: request.files.map((file: any) => ({
                  key: file.key,
                  location: file.location,
                  size: file.size,
                  mimetype: file.mimetype,
                  originalname: file.originalname,
                })),
              })),
            )
            .subscribe({
              next: (value) => observer.next(value),
              error: (err) => observer.error(err),
              complete: () => observer.complete(),
            });
        },
      );
    });
  }

  private createMulterUpload() {
    return multer({
      storage: multerS3({
        s3: this.s3Client as any,
        bucket: this.moduleOptions.s3.bucket,
        acl: 'public-read',
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: (req: any, file: Express.Multer.File, cb: any) => {
          if (this.defaultOptions.generateKey) {
            const key = this.defaultOptions.generateKey(req, file);
            cb(null, key);
          } else {
            const key = this.generateDefaultKey(file);
            cb(null, key);
          }
        },
      }),
      limits: {
        fileSize: this.defaultOptions.maxFileSize,
      },
      fileFilter: (req: any, file: Express.Multer.File, cb: any) => {
        if (this.validateFile(file)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('허용되지 않는 파일 형식입니다.'));
        }
      },
    });
  }

  private generateDefaultKey(file: Express.Multer.File): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const uuid = randomUUID();
    const extension = file.originalname.split('.').pop();

    return `${this.defaultOptions.destination}/${year}/${month}/${day}/${uuid}.${extension}`;
  }

  private validateFile(file: Express.Multer.File): boolean {
    if (
      !this.defaultOptions.allowedMimeTypes ||
      this.defaultOptions.allowedMimeTypes.length === 0
    ) {
      return true;
    }

    return this.defaultOptions.allowedMimeTypes.includes(file.mimetype);
  }
}
