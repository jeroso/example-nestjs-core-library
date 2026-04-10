import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isBusinessNumber', async: false })
export class IsBusinessNumberValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 하이픈 제거
    const cleanedValue = value.replace(/-/g, '');

    // 10자리 숫자 체크
    if (!/^\d{10}$/.test(cleanedValue)) {
      return false;
    }

    // 사업자등록번호 유효성 검사 알고리즘
    const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
    let sum = 0;

    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanedValue[i]) * weights[i];
    }

    // 마지막 자리 계산
    sum += Math.floor((parseInt(cleanedValue[8]) * 5) / 10);
    const checkDigit = (10 - (sum % 10)) % 10;

    return checkDigit === parseInt(cleanedValue[9]);
  }

  defaultMessage(args: ValidationArguments): string {
    const value = args.value;
    if (!value || typeof value !== 'string') {
      return '사업자등록번호를 입력해주세요.';
    }

    const cleanedValue = value.replace(/-/g, '');

    if (!/^\d{10}$/.test(cleanedValue)) {
      return '사업자등록번호는 10자리 숫자여야 합니다. (형식: XXX-XX-XXXXX)';
    }

    return '사업자등록번호 체크섬 검증에 실패했습니다. 번호를 다시 확인해주세요.';
  }
}

/**
 * 법인등록번호 검증
 */
@ValidatorConstraint({ name: 'isCorporateNumber', async: false })
export class IsCorporateNumberValidator implements ValidatorConstraintInterface {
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

    // 법인등록번호 유효성 검사 알고리즘
    const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
    let sum = 0;

    for (let i = 0; i < 12; i++) {
      let temp = parseInt(cleanedValue[i]) * weights[i];
      if (temp >= 10) {
        temp = Math.floor(temp / 10) + (temp % 10);
      }
      sum += temp;
    }

    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit === parseInt(cleanedValue[12]);
  }

  defaultMessage(args: ValidationArguments): string {
    const value = args.value;
    if (!value || typeof value !== 'string') {
      return '법인등록번호를 입력해주세요.';
    }

    const cleanedValue = value.replace(/-/g, '');

    if (!/^\d{13}$/.test(cleanedValue)) {
      return '법인등록번호는 13자리 숫자여야 합니다. (형식: XXXXXX-XXXXXXX)';
    }

    return '법인등록번호 체크섬 검증에 실패했습니다. 번호를 다시 확인해주세요.';
  }
}

/**
 * 사업자/법인 번호 포맷터
 */
export class BusinessNumberFormatter {
  /**
   * 사업자등록번호 포맷팅
   */
  static formatBusinessNumber(number: string): string {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 10) {
      return number;
    }

    return cleaned.replace(/(\d{3})(\d{2})(\d{5})/, '$1-$2-$3');
  }

  /**
   * 법인등록번호 포맷팅
   */
  static formatCorporateNumber(number: string): string {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 13) {
      return number;
    }

    return cleaned.replace(/(\d{6})(\d{7})/, '$1-$2');
  }

  /**
   * 사업자등록번호 마스킹
   */
  static maskBusinessNumber(number: string): string {
    const formatted = this.formatBusinessNumber(number);
    const parts = formatted.split('-');

    if (parts.length === 3) {
      return `${parts[0]}-**-*****`;
    }

    return number;
  }

  /**
   * 법인등록번호 마스킹
   */
  static maskCorporateNumber(number: string): string {
    const formatted = this.formatCorporateNumber(number);
    const parts = formatted.split('-');

    if (parts.length === 2) {
      return `${parts[0]}-*******`;
    }

    return number;
  }

  /**
   * 사업자 유형 판별
   */
  static getBusinessType(number: string): '개인' | '법인' | '알수없음' {
    const cleaned = number.replace(/[^0-9]/g, '');

    if (cleaned.length !== 10) {
      return '알수없음';
    }

    const typeCode = parseInt(cleaned.substring(3, 5));

    if (typeCode >= 1 && typeCode <= 79) {
      return '법인';
    } else if (typeCode >= 80 && typeCode <= 99) {
      return '개인';
    }

    return '알수없음';
  }
}
