# @example-core/utils

NestJS 애플리케이션을 위한 유틸리티 함수, 파이프, 헬퍼 모음입니다.

## 설치

```bash
pnpm add @example-core/utils
```

## 기능

### Pipes

#### TrimPipe

문자열 값의 앞뒤 공백을 제거하는 파이프입니다. 객체나 배열 내의 모든 문자열 값에 재귀적으로 적용됩니다.

```typescript
import { TrimPipe } from '@example-core/utils';

// 컨트롤러에서 사용
@Post()
create(@Body(new TrimPipe()) createDto: CreateUserDto) {
  // 모든 문자열 필드가 trim 처리됨
}

// 개별 파라미터에 사용
@Get(':id')
findOne(@Param('id', new TrimPipe()) id: string) {
  // id 문자열이 trim 처리됨
}
```

**특징:**

- 단일 문자열 값의 앞뒤 공백 제거
- 객체 내 모든 문자열 필드 재귀적 처리
- 배열 내 문자열 요소 처리
- null, undefined 등 다른 타입은 그대로 유지

#### ParseIntWithDefaultPipe

문자열을 정수로 변환하며, 변환 실패 시 기본값을 반환하는 파이프입니다.

```typescript
import { ParseIntWithDefaultPipe } from '@example-core/utils';

// 기본값 10으로 설정
@Get()
findAll(@Query('page', new ParseIntWithDefaultPipe(1)) page: number) {
  // page가 숫자가 아닌 경우 1을 반환
}

// 기본값 0으로 설정
@Get(':id')
findOne(@Param('id', new ParseIntWithDefaultPipe(0)) id: number) {
  // id가 숫자로 변환되지 않으면 0을 반환
}
```

**특징:**

- parseInt 실패 시 기본값 반환
- NaN 체크 자동 수행
- 10진수 변환 (radix: 10)

## 사용 예제

### 전역 파이프로 등록

```typescript
import { NestFactory } from '@nestjs/core';
import { TrimPipe } from '@example-core/utils';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 전역 파이프로 등록
  app.useGlobalPipes(new TrimPipe());

  await app.listen(3000);
}
bootstrap();
```

### 모듈에서 사용

```typescript
import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { TrimPipe } from '@example-core/utils';

@Module({
  providers: [
    {
      provide: APP_PIPE,
      useClass: TrimPipe,
    },
  ],
})
export class AppModule {}
```

### DTO 검증과 함께 사용

```typescript
import { IsString, IsNotEmpty } from 'class-validator';
import { TrimPipe } from '@example-core/utils';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  email: string;
}

// 컨트롤러
@Post()
@UsePipes(new TrimPipe(), new ValidationPipe())
create(@Body() createUserDto: CreateUserDto) {
  // Trim 후 검증 수행
}
```

## API Reference

### TrimPipe 클래스

```typescript
class TrimPipe implements PipeTransform {
  transform(value: any): any;
}
```

### ParseIntWithDefaultPipe 클래스

```typescript
class ParseIntWithDefaultPipe implements PipeTransform<string, number> {
  constructor(defaultValue: number);
  transform(value: string): number;
}
```
