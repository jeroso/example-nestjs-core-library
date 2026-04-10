# @example-core/storage

AWS S3 기반 파일 스토리지 관리 모듈

## 설치

```bash
pnpm add @example-core/storage
```

## 기능

- AWS S3 파일 업로드/다운로드/삭제
- 이미지 리사이징 및 최적화 (Sharp)
- 파일 업로드 인터셉터
- 파일 검증
- CDN URL 생성
- Presigned URL 생성

## 개념 설명

### Presigned URL이란?

Presigned URL은 AWS S3에 대한 **임시 접근 권한을 부여하는 URL**입니다. 이 URL을 통해 AWS 자격 증명이 없는 사용자도 제한된 시간 동안 특정 S3 객체에 접근할 수 있습니다.

#### 작동 원리

1. **서버가 URL 생성**: 서버가 AWS SDK를 사용하여 서명된 URL을 생성
2. **클라이언트에게 전달**: 생성된 URL을 클라이언트(브라우저/앱)에 전달
3. **직접 통신**: 클라이언트가 서버를 거치지 않고 S3와 직접 통신
4. **자동 만료**: 지정된 시간이 지나면 URL이 자동으로 무효화

#### 장점

- **서버 부하 감소**: 파일이 서버를 거치지 않아 대역폭과 메모리 절약
- **성능 향상**: 클라이언트와 S3 간 직접 통신으로 빠른 전송 속도
- **보안**: 임시 URL로 노출 위험 최소화, 시간 제한으로 자동 만료
- **확장성**: 대용량 파일이나 많은 동시 접속 처리 가능
- **비용 절감**: 서버 트래픽 감소로 인한 비용 절약

#### 사용 사례

- **프로필 사진 업로드**: 사용자가 브라우저에서 S3로 직접 업로드
- **파일 다운로드**: 인증된 사용자에게만 제한된 시간 동안 다운로드 허용
- **대용량 파일 처리**: 동영상, 백업 파일 등 큰 파일 업/다운로드
- **임시 공유**: 특정 기간 동안만 유효한 파일 공유 링크 생성

#### 예시

```javascript
// 클라이언트 측 코드 예시
async function uploadFileToS3() {
  // 1. 서버에 Presigned URL 요청
  const response = await fetch('/api/get-upload-url?filename=photo.jpg');
  const { url } = await response.json();

  // 2. S3에 직접 파일 업로드 (서버를 거치지 않음)
  const file = document.getElementById('file-input').files[0];
  await fetch(url, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': file.type,
    },
  });

  // 3. 업로드 완료
  console.log('파일이 S3에 직접 업로드되었습니다!');
}
```

## 사용법

### 모듈 설정

```typescript
import { StorageModule } from '@example-core/storage';

@Module({
  imports: [
    StorageModule.forRoot({
      s3: {
        region: 'ap-northeast-2',
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
        bucket: 'my-bucket',
        cdnUrl: 'https://cdn.example.com',
      },
      imageProcessing: {
        maxWidth: 4096,
        maxHeight: 4096,
        quality: 85,
        formats: ['jpeg', 'webp'],
      },
      upload: {
        maxFileSize: 10 * 1024 * 1024, // 10MB
        allowedMimeTypes: ['image/jpeg', 'image/png'],
        destination: 'uploads',
      },
    }),
  ],
})
export class AppModule {}
```

### 비동기 설정

```typescript
StorageModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: (configService: ConfigService) => ({
    s3: {
      region: configService.get('AWS_REGION'),
      credentials: {
        accessKeyId: configService.get('AWS_ACCESS_KEY_ID'),
        secretAccessKey: configService.get('AWS_SECRET_ACCESS_KEY'),
      },
      bucket: configService.get('S3_BUCKET'),
      cdnUrl: configService.get('CDN_URL'),
    },
  }),
  inject: [ConfigService],
});
```

### S3 서비스 사용

```typescript
import { S3Service } from '@example-core/storage';

@Injectable()
export class FileService {
  constructor(private readonly s3Service: S3Service) {}

  async uploadFile(buffer: Buffer, key: string) {
    const result = await this.s3Service.upload(key, buffer, 'image/jpeg', { userId: '123' });
    return result;
  }

  async downloadFile(key: string) {
    const buffer = await this.s3Service.download(key);
    return buffer;
  }

  async deleteFile(key: string) {
    await this.s3Service.delete(key);
  }

  async getPresignedUrl(key: string) {
    const url = await this.s3Service.getPresignedDownloadUrl(key, {
      expiresIn: 3600, // 1시간 동안 유효
    });
    return url;
  }
}
```

### 이미지 처리

```typescript
import { ImageService } from '@example-core/storage';

@Injectable()
export class PhotoService {
  constructor(private readonly imageService: ImageService) {}

  async processImage(buffer: Buffer) {
    // 리사이징
    const resized = await this.imageService.resize(buffer, {
      width: 800,
      height: 600,
      fit: 'cover',
      format: 'webp',
      quality: 85,
    });

    // 썸네일 생성
    const thumbnail = await this.imageService.createThumbnail(buffer);

    // 최적화
    const optimized = await this.imageService.optimize(buffer);

    // 워터마크 추가
    const watermarked = await this.imageService.addWatermark(buffer, watermarkBuffer, 'southeast');

    return { resized, thumbnail, optimized, watermarked };
  }

  async generateResponsiveImages(buffer: Buffer) {
    const images = await this.imageService.generateResponsiveImages(buffer, 'product/image.jpg', [
      { suffix: 'small', width: 320 },
      { suffix: 'medium', width: 768 },
      { suffix: 'large', width: 1920 },
    ]);
    return images;
  }
}
```

### 파일 업로드 컨트롤러

```typescript
import { FileUploadInterceptor, UploadedFile, FileValidator, FILE_SIZE } from '@example-core/storage';

@Controller('files')
export class FileController {
  constructor(
    private readonly s3Service: S3Service,
    private readonly imageService: ImageService,
  ) {}

  @Post('upload')
  @UseInterceptors(
    new FileUploadInterceptor({
      fieldName: 'file',
      maxFileSize: 5 * FILE_SIZE.MB,
      allowedMimeTypes: ['image/jpeg', 'image/png'],
    }),
  )
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    // 파일 검증
    FileValidator.validateImage(file, {
      maxSize: 5 * FILE_SIZE.MB,
      required: true,
    });

    return {
      key: file.key,
      location: file.location,
      size: file.size,
    };
  }

  @Post('upload-multiple')
  @UseInterceptors(
    new MultiFileUploadInterceptor({
      fieldName: 'files',
      maxFiles: 10,
      maxFileSize: 5 * FILE_SIZE.MB,
    }),
  )
  async uploadMultiple(@UploadedFiles() files: Express.Multer.File[]) {
    return files.map((file) => ({
      key: file.key,
      location: file.location,
      size: file.size,
    }));
  }
}
```

### CDN URL 생성

```typescript
import { CdnUtil } from '@example-core/storage';

@Injectable()
export class MediaService {
  constructor(private readonly cdnUtil: CdnUtil) {}

  getImageUrl(key: string) {
    // 기본 CDN URL
    const url = this.cdnUtil.generateUrl(key);

    // 최적화된 이미지 URL
    const optimizedUrl = this.cdnUtil.generateOptimizedImageUrl(key, {
      width: 800,
      quality: 85,
      format: 'webp',
    });

    // 썸네일 URL
    const thumbnailUrl = this.cdnUtil.generateThumbnailUrl(key, 'medium');

    // 반응형 이미지 srcset
    const srcset = this.cdnUtil.generateSrcSet(key);

    return { url, optimizedUrl, thumbnailUrl, srcset };
  }
}
```

### 파일 검증

```typescript
import { FileValidator, MIME_TYPES, FILE_SIZE } from '@example-core/storage';

// 이미지 검증
FileValidator.validateImage(file, {
  maxSize: 5 * FILE_SIZE.MB,
  required: true,
});

// 문서 검증
FileValidator.validateDocument(file, {
  maxSize: 10 * FILE_SIZE.MB,
});

// 커스텀 검증
FileValidator.validate(file, {
  maxSize: 1 * FILE_SIZE.GB,
  allowedMimeTypes: [MIME_TYPES.PDF, MIME_TYPES.DOCX],
  allowedExtensions: ['pdf', 'docx'],
});

// 여러 파일 검증
FileValidator.validateMultiple(files, {
  minFiles: 1,
  maxFiles: 10,
  maxSize: 5 * FILE_SIZE.MB,
});
```

## API

### S3Service

- `upload(key, body, contentType?, metadata?)` - 파일 업로드
- `download(key)` - 파일 다운로드
- `delete(key)` - 파일 삭제
- `deleteMany(keys)` - 여러 파일 삭제
- `exists(key)` - 파일 존재 확인
- `getMetadata(key)` - 메타데이터 조회
- `list(prefix?, maxKeys?)` - 파일 목록 조회
- `copy(sourceKey, destinationKey)` - 파일 복사
- `getPresignedUploadUrl(key, options?)` - 업로드용 Presigned URL 생성 (임시 업로드 권한)
- `getPresignedDownloadUrl(key, options?)` - 다운로드용 Presigned URL 생성 (임시 다운로드 권한)
- `getPublicUrl(key)` - 공개 URL 생성

### ImageService

- `resize(buffer, options)` - 이미지 리사이징
- `createThumbnail(buffer, width?, height?)` - 썸네일 생성
- `getMetadata(buffer)` - 메타데이터 추출
- `optimize(buffer, format?)` - 이미지 최적화
- `addWatermark(imageBuffer, watermarkBuffer, position?)` - 워터마크 추가
- `crop(buffer, left, top, width, height)` - 이미지 크롭
- `rotate(buffer, angle)` - 이미지 회전
- `toGrayscale(buffer)` - 흑백 변환
- `blur(buffer, sigma?)` - 블러 처리
- `uploadResizedImage(buffer, key, options)` - 리사이징 후 업로드
- `generateResponsiveImages(buffer, baseKey, sizes)` - 반응형 이미지 생성

### CdnUtil

- `generateUrl(key)` - CDN URL 생성
- `generateOptimizedImageUrl(key, options)` - 최적화 이미지 URL
- `generateThumbnailUrl(key, size)` - 썸네일 URL
- `generateSrcSet(key, widths)` - srcset 생성
- `generatePictureSources(key, formats)` - picture 소스 생성
- `generateSecureUrl(key, token)` - 보안 URL
- `generateCacheBustedUrl(key, version?)` - 캐시 버스팅 URL
- `generateDownloadUrl(key, filename?)` - 다운로드 URL
- `generateStreamingUrl(key, protocol)` - 스트리밍 URL
