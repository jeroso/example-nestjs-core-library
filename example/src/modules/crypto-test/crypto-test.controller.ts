import { Controller, Get, Post, Query, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CryptoService } from '@example-core/server';

import { EncryptDto, DecryptQueryDto } from './dto/crypto-test.dto';

/**
 * MySQL 호환 암복호화 테스트 컨트롤러
 *
 * 실제 서비스에서 사용 예시:
 * ```typescript
 * // 서비스에서 DB 데이터 복호화
 * async getMember(id: string) {
 *   const member = await this.db.findOne({ where: { id } });
 *   const decryptedBirth = this.cryptoService.aesDecrypt(member.encryptedBirth, process.env.MYSQL_KEY);
 *   return { ...member, birth: decryptedBirth };
 * }
 * ```
 */

@ApiTags('Crypto Test')
@Controller('crypto-test')
export class CryptoTestController {
  constructor(private readonly cryptoService: CryptoService) {}

  @Get('decrypt')
  @ApiOperation({ summary: 'AES 복호화 테스트' })
  decryptValue(@Query() query: DecryptQueryDto) {
    const { value } = query;
    try {
      const decrypted = this.cryptoService.aesDecrypt(value);

      return {
        success: true,
        encrypted: value,
        decrypted,
      };
    } catch (error) {
      console.error('Decryption failed:', error);
      return {
        success: false,
        encrypted: value,
        error: '복호화에 실패했습니다.',
      };
    }
  }

  @Post('encrypt')
  @ApiOperation({ summary: 'AES 암호화 테스트' })
  encryptValue(@Body() body: EncryptDto) {
    try {
      const encrypted = this.cryptoService.aesEncrypt(body.text);

      return {
        success: true,
        text: body.text,
        encrypted,
      };
    } catch (error) {
      console.error('Encryption failed:', error);
      return {
        success: false,
        text: body.text,
        error: '암호화에 실패했습니다.',
      };
    }
  }
}
