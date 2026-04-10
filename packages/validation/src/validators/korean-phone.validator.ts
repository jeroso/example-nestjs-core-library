import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

@ValidatorConstraint({ name: 'isKoreanPhone', async: false })
export class IsKoreanPhoneValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 하이픈 제거
    const cleanedValue = value.replace(/-/g, '');

    // 길이 체크
    if (cleanedValue.length < 8 || cleanedValue.length > 11) {
      return false;
    }

    // 한국 전화번호 패턴
    const patterns = [
      /^01[0-9]{8,9}$/, // 휴대폰 (010, 011, 016, 017, 018, 019)
      /^02[0-9]{7,8}$/, // 서울
      /^0[3-6][0-9]{7,8}$/, // 지역번호
      /^070[0-9]{7,8}$/, // 인터넷전화
      /^050[0-9]{8,9}$/, // 평생번호
      /^15[0-9]{6}$/, // 1588, 1577 등
      /^16[0-9]{6}$/, // 1688, 1644 등
      /^18[0-9]{6}$/, // 1899, 1855 등
    ];

    // 기본 패턴 검증
    const isValidPattern = patterns.some((pattern) => pattern.test(cleanedValue));

    if (!isValidPattern) {
      return false;
    }

    // 휴대폰 번호 특별 검증
    if (cleanedValue.startsWith('010') && cleanedValue.length !== 11) {
      return false;
    }

    try {
      // libphonenumber-js로 추가 검증
      const phoneNumberWithCountryCode = '+82' + cleanedValue.substring(1);
      const phoneNumber = parsePhoneNumberFromString(phoneNumberWithCountryCode, 'KR');
      return phoneNumber ? phoneNumber.isValid() : false;
    } catch {
      // libphonenumber 파싱 실패 시에도 패턴이 맞으면 통과
      return true;
    }
  }

  defaultMessage(_args: ValidationArguments): string {
    return '올바른 한국 전화번호 형식이 아닙니다.';
  }
}

/**
 * 한국 휴대폰 번호 검증
 */
@ValidatorConstraint({ name: 'isKoreanMobile', async: false })
export class IsKoreanMobileValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 하이픈 제거
    const cleanedValue = value.replace(/-/g, '');

    // 휴대폰 번호는 정확히 10자리 또는 11자리여야 함
    // 010은 11자리, 011/016/017/018/019는 10자리 또는 11자리
    if (cleanedValue.startsWith('010')) {
      if (cleanedValue.length !== 11) {
        return false;
      }
    } else if (cleanedValue.startsWith('01')) {
      if (cleanedValue.length !== 10 && cleanedValue.length !== 11) {
        return false;
      }
    } else {
      return false;
    }

    // 휴대폰 번호 패턴 (010, 011, 016, 017, 018, 019)
    const mobilePattern = /^01[0-9]{8,9}$/;

    if (!mobilePattern.test(cleanedValue)) {
      return false;
    }

    try {
      // +82를 붙여서 국가 코드 형식으로 파싱
      const phoneNumber = parsePhoneNumberFromString('+82' + cleanedValue.substring(1), 'KR');
      // 한국 휴대폰 번호는 isValid만 체크 (getType이 항상 MOBILE을 반환하지 않음)
      return phoneNumber ? phoneNumber.isValid() : false;
    } catch {
      // libphonenumber 파싱 실패 시에도 패턴이 맞으면 통과
      return true;
    }
  }

  defaultMessage(_args: ValidationArguments): string {
    return '올바른 한국 휴대폰 번호 형식이 아닙니다.';
  }
}

/**
 * 전화번호 포맷터
 */
export class PhoneNumberFormatter {
  /**
   * 전화번호 포맷팅 (하이픈 추가)
   */
  static format(phoneNumber: string): string {
    const cleaned = phoneNumber.replace(/[^0-9]/g, '');

    // 휴대폰 번호
    if (cleaned.startsWith('01')) {
      if (cleaned.length === 10) {
        return cleaned.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
      } else if (cleaned.length === 11) {
        return cleaned.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
      }
    }

    // 서울 지역번호
    if (cleaned.startsWith('02')) {
      if (cleaned.length === 9) {
        return cleaned.replace(/(\d{2})(\d{3})(\d{4})/, '$1-$2-$3');
      } else if (cleaned.length === 10) {
        return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '$1-$2-$3');
      }
    }

    // 기타 지역번호
    if (cleaned.startsWith('0')) {
      if (cleaned.length === 10) {
        return cleaned.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
      } else if (cleaned.length === 11) {
        return cleaned.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3');
      }
    }

    // 대표번호 (15xx, 16xx, 18xx)
    if (cleaned.match(/^1[5-8]\d{6}$/)) {
      return cleaned.replace(/(\d{4})(\d{4})/, '$1-$2');
    }

    return phoneNumber;
  }

  /**
   * 국제 형식으로 변환
   */
  static toInternational(phoneNumber: string): string {
    const cleaned = phoneNumber.replace(/[^0-9]/g, '');

    if (cleaned.startsWith('0')) {
      return '+82' + cleaned.substring(1);
    }

    if (cleaned.startsWith('82')) {
      return '+' + cleaned;
    }

    return phoneNumber;
  }

  /**
   * 마스킹 처리
   */
  static mask(phoneNumber: string): string {
    const formatted = this.format(phoneNumber);
    const parts = formatted.split('-');

    if (parts.length === 3) {
      return `${parts[0]}-****-${parts[2]}`;
    }

    if (parts.length === 2) {
      return `${parts[0]}-****`;
    }

    return phoneNumber;
  }
}
