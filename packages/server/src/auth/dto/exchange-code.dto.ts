import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ExchangeCodeDto {
  @ApiProperty({
    description: 'Authorization code from Keycloak',
    example: 'abc123def456',
  })
  @IsNotEmpty()
  @IsString()
  code!: string;

  @ApiProperty({
    description: 'PKCE code verifier',
    example: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
  })
  @IsNotEmpty()
  @IsString()
  codeVerifier!: string;

  @ApiProperty({
    description: 'Redirect URI used in authorization request',
    example: 'https://yourapp.com/callback',
  })
  @IsNotEmpty()
  @IsString()
  redirectUri!: string;
}
