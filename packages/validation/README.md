# @example-core/validation

한국 특화 커스텀 검증 모듈

## 설치

```bash
pnpm add @example-core/validation
```

## 기능

- 한국 전화번호 검증
- 사업자등록번호/법인등록번호 검증
- 주민등록번호/외국인등록번호 검증 (마스킹)
- 한국 우편번호 검증
- 강력한 비밀번호 검증
- 날짜 범위 검증

## 사용법

### 모듈 설정

```typescript
import { ValidationModule } from '@example-core/validation';

@Module({
  imports: [ValidationModule],
})
export class AppModule {}
```

### 한국 전화번호 검증

```typescript
import { IsKoreanPhone, IsKoreanMobile } from '@example-core/validation';

export class CreateUserDto {
  @IsKoreanPhone()
  phone: string; // 모든 한국 전화번호

  @IsKoreanMobile()
  mobile: string; // 휴대폰 번호만
}

// 전화번호 포맷팅
import { PhoneNumberFormatter } from '@example-core/validation';

const formatted = PhoneNumberFormatter.format('01012345678');
// 결과: '010-1234-5678'

const international = PhoneNumberFormatter.toInternational('01012345678');
// 결과: '+821012345678'

const masked = PhoneNumberFormatter.mask('010-1234-5678');
// 결과: '010-****-5678'
```

### 사업자등록번호 검증

```typescript
import { IsBusinessNumber, IsCorporateNumber } from '@example-core/validation';

export class CreateCompanyDto {
  @IsBusinessNumber()
  businessNumber: string; // 사업자등록번호

  @IsCorporateNumber()
  corporateNumber: string; // 법인등록번호
}

// 사업자번호 포맷팅
import { BusinessNumberFormatter } from '@example-core/validation';

const formatted = BusinessNumberFormatter.formatBusinessNumber('1234567890');
// 결과: '123-45-67890'

const masked = BusinessNumberFormatter.maskBusinessNumber('123-45-67890');
// 결과: '123-**-*****'

const type = BusinessNumberFormatter.getBusinessType('1234567890');
// 결과: '법인' 또는 '개인'
```

### 주민등록번호 검증 (보안 주의)

```typescript
import { IsResidentNumber, IsForeignerNumber } from '@example-core/validation';

export class VerifyIdentityDto {
  @IsResidentNumber()
  residentNumber: string; // 주민등록번호

  @IsForeignerNumber()
  foreignerNumber: string; // 외국인등록번호
}

// 주민번호 유틸리티
import { ResidentNumberUtil } from '@example-core/validation';

const masked = ResidentNumberUtil.mask('9001011234567');
// 결과: '900101-*******'

const partialMasked = ResidentNumberUtil.partialMask('9001011234567');
// 결과: '900101-1******'

const birthDate = ResidentNumberUtil.extractBirthDate('9001011234567');
// 결과: Date 객체

const gender = ResidentNumberUtil.extractGender('9001011234567');
// 결과: '남성' 또는 '여성'

const age = ResidentNumberUtil.calculateAge('9001011234567');
// 결과: 나이 (숫자)

const isKorean = ResidentNumberUtil.isKorean('9001011234567');
// 결과: true (내국인) 또는 false (외국인)
```

### 우편번호 검증

```typescript
import { IsKoreanPostalCode, IsOldKoreanPostalCode } from '@example-core/validation';

export class AddressDto {
  @IsKoreanPostalCode()
  postalCode: string; // 새 우편번호 (5자리)

  @IsOldKoreanPostalCode()
  oldPostalCode: string; // 구 우편번호 (6자리)
}

// 우편번호 유틸리티
import { PostalCodeUtil } from '@example-core/validation';

const formatted = PostalCodeUtil.format('123456');
// 결과: '123-456' (구 우편번호)

const region = PostalCodeUtil.extractRegion('06234');
// 결과: '서울특별시'

const type = PostalCodeUtil.getType('06234');
// 결과: '새우편번호'
```

### 강력한 비밀번호 검증

```typescript
import { IsStrongPassword } from '@example-core/validation';

export class ChangePasswordDto {
  @IsStrongPassword({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    prohibitSequential: true,
    prohibitRepeating: true,
  })
  password: string;
}

// 비밀번호 강도 체크
import { PasswordStrengthChecker } from '@example-core/validation';

const strength = PasswordStrengthChecker.calculateStrength('MyP@ssw0rd');
// 결과: { score: 85, level: '강함', feedback: [] }

// 비밀번호 생성
const password = PasswordStrengthChecker.generate({
  length: 16,
  includeUppercase: true,
  includeLowercase: true,
  includeNumbers: true,
  includeSpecialChars: true,
});
// 결과: 'xK9#mP2$nL4@qR7!'
```

### 날짜 범위 검증

```typescript
import { IsDateRange, IsDatePeriod } from '@example-core/validation';

export class EventDto {
  @IsDateRange({
    min: new Date('2024-01-01'),
    max: new Date('2024-12-31'),
    allowFuture: true,
    allowPast: false,
    workingDaysOnly: true,
  })
  eventDate: Date;

  @IsDatePeriod({
    minDuration: 1,
    maxDuration: 30,
  })
  period: {
    startDate: Date;
    endDate: Date;
  };
}

// 날짜 유틸리티
import { DateUtil } from '@example-core/validation';

const formatted = DateUtil.format(new Date(), 'YYYY-MM-DD HH:mm:ss');
// 결과: '2024-01-15 14:30:00'

const diff = DateUtil.getDifference(date1, date2, 'days');
// 결과: 일수 차이

const businessDay = DateUtil.addBusinessDays(new Date(), 5);
// 결과: 5 영업일 후 날짜

const age = DateUtil.calculateAge('1990-01-01');
// 결과: 만 나이

const koreanAge = DateUtil.calculateKoreanAge('1990-01-01');
// 결과: 한국 나이
```

## 전체 DTO 예제

```typescript
import {
  IsKoreanPhone,
  IsBusinessNumber,
  IsKoreanPostalCode,
  IsStrongPassword,
  IsDateRange,
} from '@example-core/validation';

export class SignUpDto {
  @IsEmail()
  email: string;

  @IsStrongPassword({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
  })
  password: string;

  @IsKoreanPhone()
  phone: string;

  @IsBusinessNumber()
  @IsOptional()
  businessNumber?: string;

  @IsKoreanPostalCode()
  postalCode: string;

  @IsDateRange({
    min: '1900-01-01',
    max: new Date(),
    allowFuture: false,
  })
  birthDate: Date;
}
```

## 보안 주의사항

- 주민등록번호는 개인정보보호법에 따라 수집/저장 시 주의 필요
- 실제 서비스에서는 마스킹된 형태로만 저장 권장
- 비밀번호는 반드시 해싱하여 저장
- 민감한 정보는 암호화하여 전송/저장

## API

### 데코레이터

- `@IsKoreanPhone()` - 한국 전화번호
- `@IsKoreanMobile()` - 한국 휴대폰
- `@IsBusinessNumber()` - 사업자등록번호
- `@IsCorporateNumber()` - 법인등록번호
- `@IsResidentNumber()` - 주민등록번호
- `@IsForeignerNumber()` - 외국인등록번호
- `@IsKoreanPostalCode()` - 우편번호 (5자리)
- `@IsOldKoreanPostalCode()` - 구 우편번호 (6자리)
- `@IsStrongPassword(options)` - 강력한 비밀번호
- `@IsDateRange(options)` - 날짜 범위
- `@IsDatePeriod(options)` - 날짜 기간

### 유틸리티 클래스

- `PhoneNumberFormatter` - 전화번호 포맷팅
- `BusinessNumberFormatter` - 사업자번호 포맷팅
- `ResidentNumberUtil` - 주민번호 유틸리티
- `PostalCodeUtil` - 우편번호 유틸리티
- `PasswordStrengthChecker` - 비밀번호 강도 체크
- `DateUtil` - 날짜 유틸리티
