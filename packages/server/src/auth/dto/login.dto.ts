import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: '사용자 이메일 또는 사용자명',
    example: 'level1',
  })
  @IsString()
  @IsNotEmpty()
  username!: string;

  @ApiProperty({
    description: '사용자 비밀번호',
    example: '1234',
    minLength: 4,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  password!: string;
}

export class CognitoLoginDto extends LoginDto {
  @ApiProperty({
    description: 'Cognito 클라이언트 ID',
    required: false,
  })
  @IsString()
  clientId?: string;
}

export class KeycloakLoginDto extends LoginDto {
  @ApiProperty({
    description: 'Keycloak 클라이언트 ID',
    required: false,
    example: 'example-client',
  })
  @IsString()
  clientId?: string;

  @ApiProperty({
    description: 'Keycloak Realm',
    required: false,
    example: 'example',
  })
  @IsString()
  realm?: string;
}
