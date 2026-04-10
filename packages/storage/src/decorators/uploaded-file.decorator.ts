import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';

/**
 * 업로드된 단일 파일 추출 데코레이터
 */
export const UploadedFile = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const file = request.file;

    if (!file) {
      throw new BadRequestException('파일이 업로드되지 않았습니다.');
    }

    if (data) {
      return file[data];
    }

    return file;
  },
);

/**
 * 업로드된 여러 파일 추출 데코레이터
 */
export const UploadedFiles = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const files = request.files;

    if (!files || files.length === 0) {
      throw new BadRequestException('파일이 업로드되지 않았습니다.');
    }

    if (data) {
      return files.map((file: any) => file[data]);
    }

    return files;
  },
);

/**
 * 파일 메타데이터만 추출하는 데코레이터
 */
export const FileMetadata = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  const file = request.file;

  if (!file) {
    return null;
  }

  return {
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    key: file.key,
    location: file.location,
  };
});

/**
 * 여러 파일의 메타데이터만 추출하는 데코레이터
 */
export const FilesMetadata = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  const files = request.files;

  if (!files || files.length === 0) {
    return [];
  }

  return files.map((file: any) => ({
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    key: file.key,
    location: file.location,
  }));
});
