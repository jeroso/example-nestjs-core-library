import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { IsStrongPassword } from '@example-core/validation';

export class CreateMemberDto {
  @ApiProperty({
    description: '회원 ID',
    example: 'user006',
    maxLength: 20,
  })
  @IsNotEmpty({ message: '회원 ID는 필수입니다' })
  @IsString({ message: '회원 ID는 문자열이어야 합니다' })
  @MinLength(3, { message: '회원 ID는 최소 3자 이상이어야 합니다' })
  @MaxLength(20, { message: '회원 ID는 최대 20자까지 가능합니다' })
  memId: string;

  @ApiProperty({
    description: '닉네임',
    example: '새로운사용자',
    maxLength: 20,
    required: false,
  })
  @IsOptional()
  @IsString({ message: '닉네임은 문자열이어야 합니다' })
  @MaxLength(20, { message: '닉네임은 최대 20자까지 가능합니다' })
  memNickname?: string;

  @ApiProperty({
    description: '이메일',
    example: 'newuser@example.com',
    maxLength: 256,
    required: false,
  })
  @IsOptional()
  @IsEmail({}, { message: '올바른 이메일 형식이 아닙니다' })
  @MaxLength(256, { message: '이메일은 최대 256자까지 가능합니다' })
  memEmail?: string;

  @ApiProperty({
    description: '비밀번호',
    example: 'Password123!',
    required: false,
  })
  @IsOptional()
  @IsString({ message: '비밀번호는 문자열이어야 합니다' })
  @IsStrongPassword({}, { message: '비밀번호는 8자 이상, 영문/숫자/특수문자를 포함해야 합니다' })
  password?: string;
}
