import * as crypto from 'crypto';
import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

@Injectable()
export class HashingService {
  /**
   * Argon2 해싱 (권장)
   */
  async hash(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16, // 64 MB
      timeCost: 3,
      parallelism: 1,
    });
  }

  /**
   * Argon2 검증
   */
  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  /**
   * Argon2 리해싱 필요 여부 확인
   */
  async needsRehash(hash: string): Promise<boolean> {
    return argon2.needsRehash(hash, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16,
      timeCost: 3,
      parallelism: 1,
    });
  }

  /**
   * 커스텀 옵션으로 Argon2 해싱
   */
  async hashWithOptions(
    password: string,
    options: {
      memoryCost?: number;
      timeCost?: number;
      parallelism?: number;
      saltLength?: number;
    } = {},
  ): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: options.memoryCost || 2 ** 16,
      timeCost: options.timeCost || 3,
      parallelism: options.parallelism || 1,
      saltLength: options.saltLength || 16,
    });
  }

  /**
   * PBKDF2 해싱 (레거시 지원)
   */
  async pbkdf2Hash(
    password: string,
    salt?: string,
    iterations: number = 100000,
  ): Promise<{ hash: string; salt: string }> {
    const actualSalt = salt || crypto.randomBytes(32).toString('hex');

    return new Promise((resolve, reject) => {
      crypto.pbkdf2(password, actualSalt, iterations, 64, 'sha512', (err, derivedKey) => {
        if (err) reject(err);
        else {
          resolve({
            hash: derivedKey.toString('hex'),
            salt: actualSalt,
          });
        }
      });
    });
  }

  /**
   * PBKDF2 검증
   */
  async pbkdf2Verify(
    password: string,
    hash: string,
    salt: string,
    iterations: number = 100000,
  ): Promise<boolean> {
    const result = await this.pbkdf2Hash(password, salt, iterations);
    return result.hash === hash;
  }

  /**
   * Scrypt 해싱
   */
  async scryptHash(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
    const actualSalt = salt || crypto.randomBytes(32).toString('hex');

    return new Promise((resolve, reject) => {
      crypto.scrypt(password, actualSalt, 64, (err, derivedKey) => {
        if (err) reject(err);
        else {
          resolve({
            hash: derivedKey.toString('hex'),
            salt: actualSalt,
          });
        }
      });
    });
  }

  /**
   * Scrypt 검증
   */
  async scryptVerify(password: string, hash: string, salt: string): Promise<boolean> {
    const result = await this.scryptHash(password, salt);
    return result.hash === hash;
  }

  /**
   * 간단한 SHA256 해싱 (비밀번호용으로 권장하지 않음)
   */
  sha256(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  /**
   * 간단한 SHA512 해싱 (비밀번호용으로 권장하지 않음)
   */
  sha512(text: string): string {
    return crypto.createHash('sha512').update(text).digest('hex');
  }

  /**
   * 솔트 생성
   */
  generateSalt(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * 타이밍 공격 방지 비교
   */
  timingSafeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    const bufferA = Buffer.from(a);
    const bufferB = Buffer.from(b);

    return crypto.timingSafeEqual(bufferA, bufferB);
  }

  /**
   * 비밀번호 강도 계산
   */
  calculatePasswordStrength(password: string): {
    score: number;
    strength: 'weak' | 'fair' | 'good' | 'strong' | 'very-strong';
  } {
    let score = 0;

    // 길이 점수
    if (password.length >= 8) score += 10;
    if (password.length >= 12) score += 10;
    if (password.length >= 16) score += 10;

    // 문자 종류 점수
    if (/[a-z]/.test(password)) score += 10;
    if (/[A-Z]/.test(password)) score += 10;
    if (/[0-9]/.test(password)) score += 10;
    if (/[^a-zA-Z0-9]/.test(password)) score += 20;

    // 다양성 점수
    const uniqueChars = new Set(password).size;
    if (uniqueChars >= 10) score += 10;
    if (uniqueChars >= 15) score += 10;

    // 패턴 감점
    if (/(.)\1{2,}/.test(password)) score -= 10; // 반복 문자
    if (/^[a-zA-Z]+$/.test(password)) score -= 10; // 문자만
    if (/^[0-9]+$/.test(password)) score -= 10; // 숫자만

    // 점수 정규화
    score = Math.max(0, Math.min(100, score));

    // 강도 레벨
    let strength: 'weak' | 'fair' | 'good' | 'strong' | 'very-strong';
    if (score < 20) strength = 'weak';
    else if (score < 40) strength = 'fair';
    else if (score < 60) strength = 'good';
    else if (score < 80) strength = 'strong';
    else strength = 'very-strong';

    return { score, strength };
  }
}
