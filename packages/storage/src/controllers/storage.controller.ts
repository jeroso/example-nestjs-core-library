import {
  Controller,
  Get,
  Post,
  Delete,
  Put,
  Query,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  HttpStatus,
  HttpCode,
  StreamableFile,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody, ApiQuery, ApiParam } from '@nestjs/swagger';

import { S3Service } from '../services/s3.service';

@ApiTags('Storage(자동생성: enableController: true)')
@Controller('storage')
export class StorageController {
  constructor(private readonly s3Service: S3Service) {}

  @Get('presigned-upload-url')
  @ApiOperation({
    summary: 'Presigned URL 생성 (업로드용)',
    description:
      '클라이언트가 S3에 직접 파일을 업로드할 수 있는 임시 URL을 생성합니다. 클라이언트에서는 이 URL로 PUT 요청을 보내 파일을 업로드할 수 있습니다.',
  })
  @ApiQuery({
    name: 'key',
    description: 'S3에 저장될 파일 경로 (예: uploads/profile.jpg)',
    required: true,
  })
  @ApiQuery({ name: 'mimeType', description: 'MIME 타입 (예: image/jpeg)', required: true })
  @ApiQuery({ name: 'expiresIn', description: 'URL 유효시간(초)', required: false })
  async getPresignedUploadUrl(
    @Query('key') key: string,
    @Query('mimeType') mimeType: string,
    @Query('expiresIn') expiresIn?: string,
  ) {
    const ttl = expiresIn ? parseInt(expiresIn) : undefined;
    const url = await this.s3Service.getPresignedUploadUrl(key, {
      contentType: mimeType,
      expiresIn: ttl,
    });

    return {
      url,
      key,
      mimeType,
      expiresIn: ttl || 3600,
      expiresAt: new Date(Date.now() + (ttl || 3600) * 1000).toISOString(),
    };
  }

  @Get('presigned-download-url')
  @ApiOperation({
    summary: 'Presigned URL 생성 (다운로드용)',
    description:
      '클라이언트가 S3에서 직접 파일을 다운로드할 수 있는 임시 URL을 생성합니다. 프라이빗 버킷이라도 이 URL로 설정한 유효시간 동안 직접 다운로드 가능 합니다.',
  })
  @ApiQuery({ name: 'key', description: 'S3 파일 경로', required: true })
  @ApiQuery({ name: 'expiresIn', description: 'URL 유효시간(초)', required: false })
  async getPresignedDownloadUrl(@Query('key') key: string, @Query('expiresIn') expiresIn?: string) {
    const ttl = expiresIn ? parseInt(expiresIn) : undefined;
    const url = await this.s3Service.getPresignedDownloadUrl(key, {
      expiresIn: ttl,
    });

    return {
      url,
      key,
      expiresIn: ttl || 3600,
      expiresAt: new Date(Date.now() + (ttl || 3600) * 1000).toISOString(),
    };
  }

  @Post('upload')
  @ApiOperation({
    summary: '파일 업로드',
    description:
      '서버를 통해 S3에 파일을 업로드합니다. 대용량 파일의 경우 Presigned URL 사용을 권장합니다.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: '업로드할 파일',
        },
        key: {
          type: 'string',
          description: 'S3 키 (선택사항, 미지정시 자동 생성)',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File, @Body('key') key?: string) {
    if (!file) {
      throw new Error('파일이 제공되지 않았습니다.');
    }

    const fileKey = key || `uploads/${Date.now()}-${file.originalname}`;
    const result = await this.s3Service.upload(fileKey, file.buffer, file.mimetype, {
      originalName: file.originalname,
      size: file.size.toString(),
    });

    return {
      message: '파일 업로드 성공',
      ...result,
    };
  }

  @Get('download/*key')
  @ApiOperation({
    summary: '파일 다운로드',
    description:
      '서버를 통해 S3에서 파일을 다운로드합니다. 대용량 파일의 경우 Presigned URL 사용을 권장합니다.',
  })
  @ApiParam({ name: 'key', description: 'S3 파일 경로' })
  async downloadFile(
    @Param('key') key: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const buffer = await this.s3Service.download(key);
    const metadata = await this.s3Service.getMetadata(key);

    res.set({
      'Content-Type': metadata.contentType || 'application/octet-stream',
      'Content-Length': metadata.contentLength?.toString() || buffer.length.toString(),
      'Content-Disposition': `attachment; filename="${key.split('/').pop()}"`,
    });

    return new StreamableFile(buffer);
  }

  @Delete('*key')
  @ApiOperation({
    summary: '파일 삭제',
    description: 'S3에서 파일을 삭제합니다.',
  })
  @ApiParam({ name: 'key', description: 'S3 파일 경로' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteFile(@Param('key') key: string) {
    await this.s3Service.delete(key);
  }

  @Get('list')
  @ApiOperation({
    summary: '파일 목록 조회',
    description: 'S3 버킷의 파일 목록을 조회합니다.',
  })
  @ApiQuery({ name: 'prefix', description: '검색 접두사 (폴더 경로)', required: false })
  @ApiQuery({ name: 'maxKeys', description: '최대 결과 수', required: false })
  async listFiles(@Query('prefix') prefix?: string, @Query('maxKeys') maxKeys?: string) {
    const files = await this.s3Service.list(prefix, maxKeys ? parseInt(maxKeys) : undefined);

    return {
      prefix: prefix || '/',
      count: files.length,
      files,
    };
  }

  @Get('exists/*key')
  @ApiOperation({
    summary: '파일 존재 여부 확인',
    description: 'S3에 파일이 존재하는지 확인합니다.',
  })
  @ApiParam({ name: 'key', description: 'S3 파일 경로' })
  async checkFileExists(@Param('key') key: string) {
    try {
      await this.s3Service.getMetadata(key);
      return { key, exists: true };
    } catch {
      return { key, exists: false };
    }
  }

  @Get('metadata/*key')
  @ApiOperation({
    summary: '파일 메타데이터 조회',
    description: 'S3 파일의 메타데이터를 조회합니다.',
  })
  @ApiParam({ name: 'key', description: 'S3 파일 경로' })
  async getFileMetadata(@Param('key') key: string) {
    const metadata = await this.s3Service.getMetadata(key);
    return {
      key,
      ...metadata,
    };
  }

  @Post('copy')
  @ApiOperation({
    summary: '파일 복사',
    description: 'S3에서 파일을 복사합니다.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        sourceKey: {
          type: 'string',
          description: '원본 파일 경로',
        },
        targetKey: {
          type: 'string',
          description: '대상 파일 경로',
        },
      },
      required: ['sourceKey', 'targetKey'],
    },
  })
  async copyFile(@Body('sourceKey') sourceKey: string, @Body('targetKey') targetKey: string) {
    await this.s3Service.copy(sourceKey, targetKey);
    return {
      message: '파일 복사 성공',
      sourceKey,
      targetKey,
    };
  }

  @Put('move')
  @ApiOperation({
    summary: '파일 이동',
    description: 'S3에서 파일을 이동합니다.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        sourceKey: {
          type: 'string',
          description: '원본 파일 경로',
        },
        targetKey: {
          type: 'string',
          description: '대상 파일 경로',
        },
      },
      required: ['sourceKey', 'targetKey'],
    },
  })
  async moveFile(@Body('sourceKey') sourceKey: string, @Body('targetKey') targetKey: string) {
    await this.s3Service.copy(sourceKey, targetKey);
    await this.s3Service.delete(sourceKey);
    return {
      message: '파일 이동 성공',
      sourceKey,
      targetKey,
    };
  }

  @Get('public-url/*key')
  @ApiOperation({
    summary: '공개 URL 생성',
    description: 'S3 파일의 공개 URL을 생성합니다. (공개 버킷인 경우에만 작동)',
  })
  @ApiParam({ name: 'key', description: 'S3 파일 경로' })
  getPublicUrl(@Param('key') key: string) {
    const url = this.s3Service.getPublicUrl(key);
    return { key, url };
  }
}
