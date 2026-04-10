import { ApiProperty } from '@nestjs/swagger';
import { IsKoreanPhone } from '@example-core/validation';

export class FormatPhoneDto {
  @ApiProperty({
    description: '한국 전화번호',
    example: '010-1234-5678',
  })
  @IsKoreanPhone()
  phone: string;
}
