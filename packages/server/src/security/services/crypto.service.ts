import { Injectable, Inject } from '@nestjs/common';
import * as CryptoJS from 'crypto-js';

import { SECURITY_MODULE_OPTIONS } from '../constants';
import { SecurityModuleOptions } from '../interfaces/security.interface';

@Injectable()
export class CryptoService {
  private readonly secretKey: string;
  private readonly algorithm: string;

  constructor(@Inject(SECURITY_MODULE_OPTIONS) private readonly options: SecurityModuleOptions) {
    if (!options.crypto?.secretKey) {
      throw new Error('Crypto secret key is required');
    }

    this.secretKey = options.crypto.secretKey;
    this.algorithm = options.crypto.algorithm || 'AES';
  }

  /**
   * AES 암호화
   */
  encrypt(text: string): string {
    const encrypted = CryptoJS.AES.encrypt(text, this.secretKey);
    return encrypted.toString();
  }

  /**
   * AES 복호화
   */
  decrypt(encryptedText: string): string {
    const decrypted = CryptoJS.AES.decrypt(encryptedText, this.secretKey);
    return decrypted.toString(CryptoJS.enc.Utf8);
  }

  /**
   * 객체 암호화
   */
  encryptObject(obj: any): string {
    const jsonString = JSON.stringify(obj);
    return this.encrypt(jsonString);
  }

  /**
   * 객체 복호화
   */
  decryptObject<T = any>(encryptedText: string): T {
    const decrypted = this.decrypt(encryptedText);
    return JSON.parse(decrypted);
  }

  /**
   * Base64 인코딩
   */
  encodeBase64(text: string): string {
    const wordArray = CryptoJS.enc.Utf8.parse(text);
    return CryptoJS.enc.Base64.stringify(wordArray);
  }

  /**
   * Base64 디코딩
   */
  decodeBase64(encodedText: string): string {
    const wordArray = CryptoJS.enc.Base64.parse(encodedText);
    return CryptoJS.enc.Utf8.stringify(wordArray);
  }

  /**
   * SHA256 해싱
   */
  sha256(text: string): string {
    return CryptoJS.SHA256(text).toString();
  }

  /**
   * SHA512 해싱
   */
  sha512(text: string): string {
    return CryptoJS.SHA512(text).toString();
  }

  /**
   * MD5 해싱 (보안상 권장하지 않음)
   */
  md5(text: string): string {
    return CryptoJS.MD5(text).toString();
  }

  /**
   * PBKDF2 키 유도
   */
  pbkdf2(
    password: string,
    salt: string,
    iterations: number = 10000,
    keySize: number = 256,
  ): string {
    const key = CryptoJS.PBKDF2(password, salt, {
      keySize: keySize / 32,
      iterations: iterations,
    });
    return key.toString();
  }

  /**
   * 랜덤 솔트 생성
   */
  generateSalt(length: number = 32): string {
    const randomWords = CryptoJS.lib.WordArray.random(length);
    return randomWords.toString();
  }

  /**
   * 랜덤 IV 생성
   */
  generateIV(): string {
    const iv = CryptoJS.lib.WordArray.random(128 / 8);
    return iv.toString();
  }

  /**
   * 고급 AES 암호화 (IV 포함)
   */
  encryptAdvanced(text: string, iv?: string): { encrypted: string; iv: string } {
    const actualIv = iv || this.generateIV();
    const encrypted = CryptoJS.AES.encrypt(text, this.secretKey, {
      iv: CryptoJS.enc.Hex.parse(actualIv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    return {
      encrypted: encrypted.toString(),
      iv: actualIv,
    };
  }

  /**
   * 고급 AES 복호화 (IV 포함)
   */
  decryptAdvanced(encryptedText: string, iv: string): string {
    const decrypted = CryptoJS.AES.decrypt(encryptedText, this.secretKey, {
      iv: CryptoJS.enc.Hex.parse(iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    return decrypted.toString(CryptoJS.enc.Utf8);
  }

  /**
   * 데이터 서명 생성
   */
  sign(data: string, secret?: string): string {
    const key = secret || this.secretKey;
    return CryptoJS.HmacSHA256(data, key).toString();
  }

  /**
   * 데이터 서명 검증
   */
  verifySignature(data: string, signature: string, secret?: string): boolean {
    const key = secret || this.secretKey;
    const expectedSignature = this.sign(data, key);
    return expectedSignature === signature;
  }

  /**
   * 타임스탬프 기반 토큰 생성
   */
  generateTimestampToken(data: any, expiresIn: number = 3600): string {
    const timestamp = Date.now() + expiresIn * 1000;
    const payload = {
      data,
      exp: timestamp,
    };

    const token = this.encryptObject(payload);
    const signature = this.sign(token);

    return `${token}.${signature}`;
  }

  /**
   * 타임스탬프 기반 토큰 검증
   */
  verifyTimestampToken<T = any>(token: string): T | null {
    try {
      const [encryptedPayload, signature] = token.split('.');

      if (!this.verifySignature(encryptedPayload, signature)) {
        return null;
      }

      const payload = this.decryptObject<{ data: T; exp: number }>(encryptedPayload);

      if (Date.now() > payload.exp) {
        return null;
      }

      return payload.data;
    } catch {
      return null;
    }
  }

  /**
   * AES-ECB 암호화 (MySQL 호환)
   *
   * ⚠️ 보안 경고: ECB 모드는 보안에 취약하므로 레거시 MySQL 데이터 호환성을 위해서만 사용하세요.
   * 신규 데이터 암호화에는 encrypt() 또는 encryptAdvanced() 메서드를 사용하세요.
   *
   * @param text - 암호화할 평문 텍스트
   * @returns Base64로 인코딩된 암호화 텍스트
   * @throws {Error} 암호화 실패 시
   *
   * @example
   * ```typescript
   * const encrypted = cryptoService.aesEncrypt('1972-02-13');
   * ```
   */
  aesEncrypt(text: string): string {
    if (!text || !this.secretKey) {
      throw new Error('AES encryption failed');
    }

    try {
      const encrypted = CryptoJS.AES.encrypt(text, CryptoJS.enc.Utf8.parse(this.secretKey), {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7,
      });

      return encrypted.toString();
    } catch {
      throw new Error('AES encryption failed');
    }
  }

  /**
   * AES-ECB 복호화 (MySQL 호환)
   *
   * ⚠️ 보안 경고: ECB 모드는 보안에 취약하므로 레거시 MySQL 데이터 호환성을 위해서만 사용하세요.
   *
   * @param base64EncryptedText - Base64로 인코딩된 암호화 텍스트 (MySQL의 TO_BASE64() 결과)
   * @returns 복호화된 평문 텍스트
   * @throws {Error} 복호화 실패 시
   *
   * @example
   * ```typescript
   * const decrypted = cryptoService.aesDecrypt('2afAihoUG1A9if3jjIvacA==');
   * ```
   */
  aesDecrypt(base64EncryptedText: string): string {
    if (!base64EncryptedText || !this.secretKey) {
      throw new Error('AES decryption failed');
    }

    try {
      const encrypted = CryptoJS.enc.Base64.parse(base64EncryptedText);

      const decrypted = CryptoJS.AES.decrypt(
        { ciphertext: encrypted } as any,
        CryptoJS.enc.Utf8.parse(this.secretKey),
        {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.Pkcs7,
        },
      );

      const result = decrypted.toString(CryptoJS.enc.Utf8);
      if (!result) {
        throw new Error('AES decryption failed');
      }

      return result;
    } catch {
      throw new Error('AES decryption failed');
    }
  }
}
