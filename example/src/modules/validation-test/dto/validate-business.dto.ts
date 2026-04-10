import { ApiProperty } from '@nestjs/swagger';
import { IsBusinessNumber } from '@example-core/validation';

export class ValidateBusinessDto {
  @ApiProperty({
    description: '사업자등록번호',
    example: '120-86-47899',
  })
  @IsBusinessNumber()
  businessNumber: string;
}
