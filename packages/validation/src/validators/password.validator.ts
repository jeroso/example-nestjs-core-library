import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

export interface PasswordStrengthOptions {
  minLength?: number;
  maxLength?: number;
  requireUppercase?: boolean;
  requireLowercase?: boolean;
  requireNumbers?: boolean;
  requireSpecialChars?: boolean;
  requireKorean?: boolean;
  prohibitKorean?: boolean;
  prohibitSequential?: boolean;
  prohibitRepeating?: boolean;
  prohibitCommonPasswords?: boolean;
  customBlacklist?: string[];
}

@ValidatorConstraint({ name: 'isStrongPassword', async: false })
export class IsStrongPasswordValidator implements ValidatorConstraintInterface {
  private readonly defaultOptions: PasswordStrengthOptions = {
    minLength: 8,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    requireKorean: false,
    prohibitKorean: false,
    prohibitSequential: true,
    prohibitRepeating: true,
    prohibitCommonPasswords: true,
  };

  validate(value: any, args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    const options = { ...this.defaultOptions, ...(args.constraints?.[0] || {}) };

    // 길이 검증
    if (value.length < (options.minLength || 8)) {
      return false;
    }

    if (value.length > (options.maxLength || 128)) {
      return false;
    }

    // 대문자 검증
    if (options.requireUppercase && !/[A-Z]/.test(value)) {
      return false;
    }

    // 소문자 검증
    if (options.requireLowercase && !/[a-z]/.test(value)) {
      return false;
    }

    // 숫자 검증
    if (options.requireNumbers && !/\d/.test(value)) {
      return false;
    }

    // 특수문자 검증
    if (options.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) {
      return false;
    }

    // 한글 포함 검증
    if (options.requireKorean && !/[가-힣]/.test(value)) {
      return false;
    }

    // 한글 금지 검증
    if (options.prohibitKorean && /[가-힣]/.test(value)) {
      return false;
    }

    // 연속 문자 금지
    if (options.prohibitSequential && this.hasSequentialChars(value)) {
      return false;
    }

    // 반복 문자 금지
    if (options.prohibitRepeating && this.hasRepeatingChars(value)) {
      return false;
    }

    // 일반적인 비밀번호 금지
    if (options.prohibitCommonPasswords && this.isCommonPassword(value)) {
      return false;
    }

    // 커스텀 블랙리스트 검증
    if (
      options.customBlacklist &&
      options.customBlacklist.some((blocked: string) =>
        value.toLowerCase().includes(blocked.toLowerCase()),
      )
    ) {
      return false;
    }

    return true;
  }

  defaultMessage(args: ValidationArguments): string {
    const value = args.value;
    const options = { ...this.defaultOptions, ...(args.constraints?.[0] || {}) };

    if (!value || typeof value !== 'string') {
      return '비밀번호를 입력해주세요.';
    }

    // 구체적인 실패 원인 찾기
    const failures = [];

    if (value.length < (options.minLength || 8)) {
      failures.push(`최소 ${options.minLength || 8}자 이상이어야 합니다 (현재: ${value.length}자)`);
    }

    if (value.length > (options.maxLength || 128)) {
      failures.push(`최대 ${options.maxLength || 128}자 이하여야 합니다 (현재: ${value.length}자)`);
    }

    if (options.requireUppercase && !/[A-Z]/.test(value)) {
      failures.push('대문자를 최소 1개 포함해야 합니다');
    }

    if (options.requireLowercase && !/[a-z]/.test(value)) {
      failures.push('소문자를 최소 1개 포함해야 합니다');
    }

    if (options.requireNumbers && !/\d/.test(value)) {
      failures.push('숫자를 최소 1개 포함해야 합니다');
    }

    if (options.requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) {
      failures.push('특수문자를 최소 1개 포함해야 합니다');
    }

    if (options.requireKorean && !/[가-힣]/.test(value)) {
      failures.push('한글을 최소 1개 포함해야 합니다');
    }

    if (options.prohibitKorean && /[가-힣]/.test(value)) {
      failures.push('한글은 사용할 수 없습니다');
    }

    if (options.prohibitSequential && this.hasSequentialChars(value)) {
      // 연속된 문자 찾기
      const sequences = ['abc', 'bcd', '123', '234', 'qwe', 'wer'];
      const found = sequences.find((seq) => value.toLowerCase().includes(seq));
      failures.push(`연속된 문자를 사용할 수 없습니다 (예: "${found || '123'}" 발견됨)`);
    }

    if (options.prohibitRepeating && this.hasRepeatingChars(value)) {
      failures.push('같은 문자를 3번 이상 연속으로 사용할 수 없습니다');
    }

    if (options.prohibitCommonPasswords && this.isCommonPassword(value)) {
      failures.push('너무 일반적인 비밀번호입니다. 더 복잡한 비밀번호를 사용해주세요');
    }

    if (failures.length > 0) {
      return `비밀번호 검증 실패:\n${failures.map((f) => `- ${f}`).join('\n')}`;
    }

    return '비밀번호가 보안 요구사항을 충족하지 않습니다';
  }

  private hasSequentialChars(password: string): boolean {
    const sequences = [
      'abcdefghijklmnopqrstuvwxyz',
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      '0123456789',
      'qwertyuiop',
      'asdfghjkl',
      'zxcvbnm',
    ];

    const lowerPassword = password.toLowerCase();

    for (const seq of sequences) {
      for (let i = 0; i < lowerPassword.length - 2; i++) {
        const substr = lowerPassword.substring(i, i + 3);
        if (seq.includes(substr)) {
          return true;
        }
      }
    }

    return false;
  }

  private hasRepeatingChars(password: string): boolean {
    for (let i = 0; i < password.length - 2; i++) {
      if (password[i] === password[i + 1] && password[i] === password[i + 2]) {
        return true;
      }
    }
    return false;
  }

  private isCommonPassword(password: string): boolean {
    const commonPasswords = [
      'password',
      'Password',
      'password1',
      'Password1',
      '12345678',
      '123456789',
      '1234567890',
      'qwerty',
      'Qwerty',
      'qwerty123',
      'admin',
      'Admin',
      'admin123',
      'letmein',
      'welcome',
      'Welcome',
      'monkey',
      'dragon',
      'master',
      '111111',
      '000000',
      '123123',
      'iloveyou',
      'sunshine',
      'princess',
      'abc123',
      'Abc123',
      'abcd1234',
    ];

    return commonPasswords.includes(password);
  }
}

/**
 * 비밀번호 강도 측정
 */
export class PasswordStrengthChecker {
  static calculateStrength(password: string): {
    score: number;
    level: '매우약함' | '약함' | '보통' | '강함' | '매우강함';
    feedback: string[];
  } {
    let score = 0;
    const feedback: string[] = [];

    // 길이 점수
    if (password.length >= 8) score += 10;
    if (password.length >= 12) score += 10;
    if (password.length >= 16) score += 10;

    // 대문자
    if (/[A-Z]/.test(password)) {
      score += 10;
    } else {
      feedback.push('대문자를 포함하면 더 안전합니다');
    }

    // 소문자
    if (/[a-z]/.test(password)) {
      score += 10;
    } else {
      feedback.push('소문자를 포함하면 더 안전합니다');
    }

    // 숫자
    if (/\d/.test(password)) {
      score += 10;
    } else {
      feedback.push('숫자를 포함하면 더 안전합니다');
    }

    // 특수문자
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      score += 20;
    } else {
      feedback.push('특수문자를 포함하면 더 안전합니다');
    }

    // 다양성 보너스
    const types = [
      /[A-Z]/.test(password),
      /[a-z]/.test(password),
      /\d/.test(password),
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
    ].filter(Boolean).length;

    if (types >= 3) score += 10;
    if (types === 4) score += 10;

    // 패널티
    if (this.hasSequentialChars(password)) {
      score -= 15;
      feedback.push('연속된 문자를 피하세요');
    }

    if (this.hasRepeatingChars(password)) {
      score -= 15;
      feedback.push('반복되는 문자를 피하세요');
    }

    if (this.isCommonPassword(password)) {
      score -= 30;
      feedback.push('일반적인 비밀번호는 피하세요');
    }

    // 점수 정규화
    score = Math.max(0, Math.min(100, score));

    // 레벨 결정
    let level: '매우약함' | '약함' | '보통' | '강함' | '매우강함';
    if (score < 20) level = '매우약함';
    else if (score < 40) level = '약함';
    else if (score < 60) level = '보통';
    else if (score < 80) level = '강함';
    else level = '매우강함';

    return { score, level, feedback };
  }

  private static hasSequentialChars(password: string): boolean {
    const sequences = ['abc', 'bcd', 'cde', '123', '234', '345', 'qwe', 'wer', 'asd', 'sdf'];
    const lowerPassword = password.toLowerCase();

    return sequences.some((seq) => lowerPassword.includes(seq));
  }

  private static hasRepeatingChars(password: string): boolean {
    return /(.)\1{2,}/.test(password);
  }

  private static isCommonPassword(password: string): boolean {
    const commonPasswords = ['password', '12345678', 'qwerty', 'admin', 'letmein'];
    return commonPasswords.some((common) => password.toLowerCase().includes(common));
  }

  /**
   * 비밀번호 생성
   */
  static generate(
    options: {
      length?: number;
      includeUppercase?: boolean;
      includeLowercase?: boolean;
      includeNumbers?: boolean;
      includeSpecialChars?: boolean;
      excludeSimilar?: boolean;
    } = {},
  ): string {
    const config = {
      length: 16,
      includeUppercase: true,
      includeLowercase: true,
      includeNumbers: true,
      includeSpecialChars: true,
      excludeSimilar: true,
      ...options,
    };

    let charset = '';

    if (config.includeLowercase) {
      charset += config.excludeSimilar ? 'abcdefghjkmnpqrstuvwxyz' : 'abcdefghijklmnopqrstuvwxyz';
    }

    if (config.includeUppercase) {
      charset += config.excludeSimilar ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    }

    if (config.includeNumbers) {
      charset += config.excludeSimilar ? '23456789' : '0123456789';
    }

    if (config.includeSpecialChars) {
      charset += '!@#$%^&*()_+-=[]{}';
    }

    let password = '';
    const array = new Uint32Array(config.length);
    crypto.getRandomValues(array);

    for (let i = 0; i < config.length; i++) {
      password += charset[array[i] % charset.length];
    }

    return password;
  }
}
