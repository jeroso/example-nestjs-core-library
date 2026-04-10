/**
 * 비밀번호 유틸리티
 */
export class PasswordUtil {
  /**
   * 비밀번호 강도 측정
   */
  static calculateStrength(password: string): {
    score: number;
    level: '매우 약함' | '약함' | '보통' | '강함' | '매우 강함';
    details: {
      hasLowercase: boolean;
      hasUppercase: boolean;
      hasNumbers: boolean;
      hasSpecialChars: boolean;
      length: number;
      repeatingChars: boolean;
      sequentialChars: boolean;
      commonPassword: boolean;
    };
  } {
    let score = 0;
    const details = {
      hasLowercase: false,
      hasUppercase: false,
      hasNumbers: false,
      hasSpecialChars: false,
      length: password.length,
      repeatingChars: false,
      sequentialChars: false,
      commonPassword: false,
    };

    // 길이 점수
    if (password.length >= 8) score += 10;
    if (password.length >= 12) score += 10;
    if (password.length >= 16) score += 10;

    // 문자 종류 점수
    if (/[a-z]/.test(password)) {
      details.hasLowercase = true;
      score += 10;
    }
    if (/[A-Z]/.test(password)) {
      details.hasUppercase = true;
      score += 10;
    }
    if (/[0-9]/.test(password)) {
      details.hasNumbers = true;
      score += 10;
    }
    if (/[^a-zA-Z0-9]/.test(password)) {
      details.hasSpecialChars = true;
      score += 20;
    }

    // 연속 문자 감점
    if (/(.)\1{2,}/.test(password)) {
      details.repeatingChars = true;
      score -= 10;
    }

    // 순차 문자 감점
    if (this.hasSequentialChars(password)) {
      details.sequentialChars = true;
      score -= 10;
    }

    // 흔한 비밀번호 감점
    if (this.isCommonPassword(password)) {
      details.commonPassword = true;
      score -= 20;
    }

    // 점수 정규화
    score = Math.max(0, Math.min(100, score));

    let level: '매우 약함' | '약함' | '보통' | '강함' | '매우 강함';
    if (score < 20) level = '매우 약함';
    else if (score < 40) level = '약함';
    else if (score < 60) level = '보통';
    else if (score < 80) level = '강함';
    else level = '매우 강함';

    return { score, level, details };
  }

  /**
   * 순차 문자 검사
   */
  private static hasSequentialChars(password: string): boolean {
    const sequences = [
      'abcdefghijklmnopqrstuvwxyz',
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      '0123456789',
      'qwertyuiop',
      'asdfghjkl',
      'zxcvbnm',
    ];

    const lowered = password.toLowerCase();

    for (const seq of sequences) {
      for (let i = 0; i < lowered.length - 2; i++) {
        const substr = lowered.substring(i, i + 3);
        if (seq.includes(substr)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * 흔한 비밀번호 검사
   */
  private static isCommonPassword(password: string): boolean {
    const commonPasswords = [
      'password',
      '123456',
      '12345678',
      'qwerty',
      'abc123',
      'monkey',
      '1234567',
      'letmein',
      'trustno1',
      'dragon',
      'baseball',
      '111111',
      'iloveyou',
      'master',
      'sunshine',
      'ashley',
      'bailey',
      'passw0rd',
      'shadow',
      '123123',
      '654321',
      'superman',
      'qazwsx',
      'michael',
      'football',
    ];

    const lowered = password.toLowerCase();
    return commonPasswords.some((common) => lowered.includes(common));
  }

  /**
   * 비밀번호 추천 생성
   */
  static generateSecure(options?: {
    length?: number;
    includeUppercase?: boolean;
    includeLowercase?: boolean;
    includeNumbers?: boolean;
    includeSpecialChars?: boolean;
    excludeSimilar?: boolean;
  }): string {
    const opts = {
      length: 16,
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSpecialChars: true,
      excludeSimilar: false,
      ...options,
    };

    let chars = '';

    if (opts.includeLowercase) {
      chars += opts.excludeSimilar ? 'abcdefghjkmnpqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz';
    }
    if (opts.includeUppercase) {
      chars += opts.excludeSimilar ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    }
    if (opts.includeNumbers) {
      chars += opts.excludeSimilar ? '23456789' : '0123456789';
    }
    if (opts.includeSpecialChars) {
      chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
    }

    let password = '';
    for (let i = 0; i < opts.length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return password;
  }

  /**
   * 비밀번호 마스킹
   */
  static mask(password: string, showCount: number = 2): string {
    if (password.length <= showCount) {
      return '*'.repeat(password.length);
    }

    return password.substring(0, showCount) + '*'.repeat(password.length - showCount);
  }
}
