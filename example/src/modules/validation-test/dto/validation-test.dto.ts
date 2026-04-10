import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBusinessNumber,
  IsCorporateNumber,
  IsDateRange,
  IsKoreanMobile,
  IsKoreanPhone,
  IsKoreanPostalCode,
  IsResidentNumber,
  IsStrongPassword,
} from '@example-core/validation';

export class ValidationTestDto {
  @ApiProperty({
    description: '한국 전화번호 (모든 형식)',
    example: '02-1234-5678',
    required: false,
  })
  @IsOptional()
  @IsKoreanPhone()
  phone?: string;

  @ApiProperty({
    description: '한국 휴대폰 번호',
    example: '010-1234-5678',
    required: false,
  })
  @IsOptional()
  @IsKoreanMobile()
  mobile?: string;

  @ApiProperty({
    description: '사업자등록번호',
    example: '120-86-47899',
    required: false,
  })
  @IsOptional()
  @IsBusinessNumber()
  businessNumber?: string;

  @ApiProperty({
    description: '법인등록번호',
    example: '110111-0000119',
    required: false,
  })
  @IsOptional()
  @IsCorporateNumber()
  corporateNumber?: string;

  @ApiProperty({
    description: '우편번호 (신/구 형식)',
    example: '06236',
    required: false,
  })
  @IsOptional()
  @IsKoreanPostalCode()
  postalCode?: string;

  @ApiProperty({
    description: '주민등록번호 (자동 마스킹)',
    example: '900101-1011823',
    required: false,
  })
  @IsOptional()
  @IsResidentNumber()
  residentNumber?: string;

  @ApiProperty({
    description: '강력한 비밀번호',
    example: 'MySecure123!@#',
    required: false,
  })
  @IsOptional()
  @IsStrongPassword({
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    prohibitSequential: false,
    prohibitRepeating: true,
  })
  password?: string;

  @ApiProperty({
    description: '시작일',
    example: '2024-01-01',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsDateRange({ allowFuture: true })
  startDate?: string;

  @ApiProperty({
    description: '종료일',
    example: '2024-12-31',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsDateRange({ allowFuture: true })
  endDate?: string;
}
