import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isResidentNumber', async: false })
export class IsResidentNumberValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 하이픈 제거
    const cleanedValue = value.replace(/-/g, '');

    // 13자리 숫자 체크
    if (!/^\d{13}$/.test(cleanedValue)) {
      return false;
    }

    // 생년월일 유효성 검사
    const month = parseInt(cleanedValue.substring(2, 4));
    const day = parseInt(cleanedValue.substring(4, 6));
    const genderCode = parseInt(cleanedValue[6]);

    // 월 유효성
    if (month < 1 || month > 12) {
      return false;
    }

    // 일 유효성
    if (day < 1 || day > 31) {
      return false;
    }

    // 성별 코드 유효성 (1-4: 내국인, 5-8: 외국인)
    if (genderCode < 1 || genderCode > 8) {
      return false;
    }

    // 주민등록번호 체크섬 검증
    const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
    let sum = 0;

    for (let i = 0; i < 12; i++) {
      sum += parseInt(cleanedValue[i]) * weights[i];
    }

    const checkDigit = (11 - (sum % 11)) % 10;
    return checkDigit === parseInt(cleanedValue[12]);
  }

  defaultMessage(args: ValidationArguments): string {
    const value = args.value;
    if (!value || typeof value !== 'string') {
      return '주민등록번호를 입력해주세요.';
    }

    const cleanedValue = value.replace(/-/g, '');

    if (!/^\d{13}$/.test(cleanedValue)) {
      return '주민등록번호는 13자리 숫자여야 합니다. (형식: XXXXXX-XXXXXXX)';
    }

    const month = parseInt(cleanedValue.substring(2, 4));
    const day = parseInt(cleanedValue.substring(4, 6));
    const genderCode = parseInt(cleanedValue[6]);

    if (month < 1 || month > 12) {
      return '주민등록번호의 월(月)이 올바르지 않습니다. (01-12 사이여야 함)';
    }

    if (day < 1 || day > 31) {
      return '주민등록번호의 일(日)이 올바르지 않습니다. (01-31 사이여야 함)';
    }

    if (genderCode < 1 || genderCode > 8) {
      return '주민등록번호의 성별 코드가 올바르지 않습니다. (1-8 사이여야 함)';
    }

    return '주민등록번호 체크섬 검증에 실패했습니다. 번호를 다시 확인해주세요.';
  }
}

/**
 * 외국인등록번호 검증
 */
@ValidatorConstraint({ name: 'isForeignerNumber', async: false })
export class IsForeignerNumberValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 하이픈 제거
    const cleanedValue = value.replace(/-/g, '');

    // 13자리 숫자 체크
    if (!/^\d{13}$/.test(cleanedValue)) {
      return false;
    }

    // 성별 코드 확인 (5-8: 외국인)
    const genderCode = parseInt(cleanedValue[6]);
    if (genderCode < 5 || genderCode > 8) {
      return false;
    }

    // 외국인등록번호 체크섬 검증
    const weights = [2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4, 5];
    let sum = 0;

    for (let i = 0; i < 12; i++) {
      sum += parseInt(cleanedValue[i]) * weights[i];
    }

    // 외국인등록번호는 다른 검증 로직 사용
    const checkDigit = (((11 - (sum % 11)) % 10) + 2) % 10;
    return checkDigit === parseInt(cleanedValue[12]);
  }

  defaultMessage(_args: ValidationArguments): string {
    return '올바른 외국인등록번호 형식이 아닙니다.';
  }
}

/**
 * 주민/외국인등록번호 유틸리티
 */
export class ResidentNumberUtil {
  /**
   * 주민등록번호 포맷팅
   */
  static format(number: string): string {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 13) {
      return number;
    }

    return cleaned.replace(/(\d{6})(\d{7})/, '$1-$2');
  }

  /**
   * 주민등록번호 마스킹 (뒷자리 전체)
   */
  static mask(number: string): string {
    const formatted = this.format(number);
    const parts = formatted.split('-');

    if (parts.length === 2) {
      return `${parts[0]}-*******`;
    }

    return number;
  }

  /**
   * 주민등록번호 부분 마스킹 (성별 제외)
   */
  static partialMask(number: string): string {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 13) {
      return number;
    }

    const front = cleaned.substring(0, 6);
    const gender = cleaned[6];

    return `${front}-${gender}******`;
  }

  /**
   * 생년월일 추출
   */
  static extractBirthDate(number: string): Date | null {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 13) {
      return null;
    }

    const yearPrefix = cleaned.substring(0, 2);
    const month = cleaned.substring(2, 4);
    const day = cleaned.substring(4, 6);
    const genderCode = parseInt(cleaned[6]);

    // 세기 판별
    let century = '19';
    if (genderCode === 3 || genderCode === 4 || genderCode === 7 || genderCode === 8) {
      century = '20';
    } else if (genderCode === 9 || genderCode === 0) {
      century = '18';
    }

    const year = parseInt(century + yearPrefix);

    return new Date(year, parseInt(month) - 1, parseInt(day));
  }

  /**
   * 성별 추출
   */
  static extractGender(number: string): '남성' | '여성' | null {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 13) {
      return null;
    }

    const genderCode = parseInt(cleaned[6]);

    // 홀수: 남성, 짝수: 여성
    return genderCode % 2 === 1 ? '남성' : '여성';
  }

  /**
   * 나이 계산
   */
  static calculateAge(number: string): number | null {
    const birthDate = this.extractBirthDate(number);

    if (!birthDate) {
      return null;
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age;
  }

  /**
   * 내국인/외국인 구분
   */
  static isKorean(number: string): boolean | null {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 13) {
      return null;
    }

    const genderCode = parseInt(cleaned[6]);

    // 1-4: 내국인, 5-8: 외국인
    return genderCode >= 1 && genderCode <= 4;
  }
}
