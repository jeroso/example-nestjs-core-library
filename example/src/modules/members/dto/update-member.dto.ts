import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength, IsIn } from 'class-validator';

export class UpdateMemberDto {
  @ApiProperty({
    description: '닉네임',
    example: '수정된닉네임',
    maxLength: 20,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  memNickname?: string;

  @ApiProperty({
    description: '이메일',
    example: 'updated@example.com',
    maxLength: 256,
    required: false,
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(256)
  memEmail?: string;

  @ApiProperty({
    description: '회원 등급',
    example: 'S',
    enum: ['J', 'S', 'G', 'P'],
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsIn(['J', 'S', 'G', 'P'])
  memGrade?: string;
}
