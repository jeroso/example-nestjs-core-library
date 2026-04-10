import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class EncryptDto {
  @ApiProperty({ example: '1972-02-13', description: '암호화할 텍스트' })
  @IsString()
  @IsNotEmpty()
  text: string;
}

export class DecryptQueryDto {
  @ApiProperty({ example: '2afAihoUG1A9if3jjIvacA==', description: 'Base64 암호화된 값' })
  @IsString()
  @IsNotEmpty()
  value: string;
}
