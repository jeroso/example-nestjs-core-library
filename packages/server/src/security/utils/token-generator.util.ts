import * as crypto from 'crypto';

export class TokenGenerator {
  /**
   * 랜덤 토큰 생성 (URL-safe)
   */
  static generate(length: number = 32): string {
    return crypto.randomBytes(length).toString('base64url');
  }

  /**
   * 랜덤 HEX 토큰 생성
   */
  static generateHex(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * UUID v4 생성
   */
  static generateUuid(): string {
    return crypto.randomUUID();
  }

  /**
   * 숫자 OTP 생성
   */
  static generateOtp(length: number = 6): string {
    const digits = '0123456789';
    let otp = '';

    const randomBytes = crypto.randomBytes(length);
    for (let i = 0; i < length; i++) {
      otp += digits[randomBytes[i] % 10];
    }

    return otp;
  }

  /**
   * 알파벳+숫자 토큰 생성
   */
  static generateAlphanumeric(length: number = 32): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';

    const randomBytes = crypto.randomBytes(length);
    for (let i = 0; i < length; i++) {
      token += charset[randomBytes[i] % charset.length];
    }

    return token;
  }

  /**
   * 커스텀 문자셋 토큰 생성
   */
  static generateCustom(length: number, charset: string): string {
    if (!charset || charset.length === 0) {
      throw new Error('Charset cannot be empty');
    }

    let token = '';
    const randomBytes = crypto.randomBytes(length);

    for (let i = 0; i < length; i++) {
      token += charset[randomBytes[i] % charset.length];
    }

    return token;
  }

  /**
   * 타임스탬프 기반 토큰 생성
   */
  static generateTimestamped(prefix?: string): string {
    const timestamp = Date.now().toString(36);
    const random = crypto.randomBytes(16).toString('hex');

    if (prefix) {
      return `${prefix}_${timestamp}_${random}`;
    }

    return `${timestamp}_${random}`;
  }

  /**
   * 세션 토큰 생성
   */
  static generateSessionToken(): string {
    const timestamp = Date.now().toString(36);
    const random = crypto.randomBytes(24).toString('base64url');

    return `${timestamp}.${random}`;
  }

  /**
   * API 키 생성
   */
  static generateApiKey(prefix: string = 'sk'): string {
    const random = crypto.randomBytes(32).toString('base64url');
    return `${prefix}_${random}`;
  }

  /**
   * 리프레시 토큰 생성
   */
  static generateRefreshToken(): string {
    return crypto.randomBytes(64).toString('base64url');
  }

  /**
   * CSRF 토큰 생성
   */
  static generateCsrfToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * 이메일 인증 토큰 생성
   */
  static generateEmailToken(): string {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = Date.now() + 24 * 60 * 60 * 1000; // 24시간

    return `${token}.${expires.toString(36)}`;
  }

  /**
   * 이메일 인증 토큰 검증
   */
  static verifyEmailToken(token: string): boolean {
    try {
      const [, expiresStr] = token.split('.');
      const expires = parseInt(expiresStr, 36);

      return Date.now() < expires;
    } catch {
      return false;
    }
  }

  /**
   * 비밀번호 재설정 토큰 생성
   */
  static generateResetToken(): string {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = Date.now() + 60 * 60 * 1000; // 1시간
    const hash = crypto.createHash('sha256').update(token).digest('hex');

    return `${token}.${expires.toString(36)}.${hash}`;
  }

  /**
   * 비밀번호 재설정 토큰 검증
   */
  static verifyResetToken(token: string): boolean {
    try {
      const [tokenPart, expiresStr, hash] = token.split('.');
      const expires = parseInt(expiresStr, 36);

      if (Date.now() > expires) {
        return false;
      }

      const expectedHash = crypto.createHash('sha256').update(tokenPart).digest('hex');

      return hash === expectedHash;
    } catch {
      return false;
    }
  }

  /**
   * 2FA 백업 코드 생성
   */
  static generateBackupCodes(count: number = 10): string[] {
    const codes: string[] = [];

    for (let i = 0; i < count; i++) {
      const code = this.generateAlphanumeric(8);
      codes.push(`${code.slice(0, 4)}-${code.slice(4)}`);
    }

    return codes;
  }

  /**
   * 초대 코드 생성
   */
  static generateInviteCode(length: number = 8): string {
    // 혼동하기 쉬운 문자 제외 (0, O, I, l)
    const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return this.generateCustom(length, charset);
  }

  /**
   * 쿠폰 코드 생성
   */
  static generateCouponCode(prefix?: string, length: number = 8): string {
    const code = this.generateAlphanumeric(length).toUpperCase();

    if (prefix) {
      return `${prefix}-${code}`;
    }

    return code;
  }

  /**
   * 라이선스 키 생성
   */
  static generateLicenseKey(): string {
    const parts = [];

    for (let i = 0; i < 5; i++) {
      parts.push(this.generateAlphanumeric(5).toUpperCase());
    }

    return parts.join('-');
  }
}
