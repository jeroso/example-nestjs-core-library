import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';

@ValidatorConstraint({ name: 'isKoreanPostalCode', async: false })
export class IsKoreanPostalCodeValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 새 우편번호 (5자리) 형식 검증
    // 01000 ~ 63999 범위
    const postalCodePattern = /^[0-6][0-9]{4}$/;

    if (!postalCodePattern.test(value)) {
      return false;
    }

    const code = parseInt(value);

    // 유효한 우편번호 범위
    return code >= 1000 && code <= 63999;
  }

  defaultMessage(_args: ValidationArguments): string {
    return '올바른 우편번호 형식이 아닙니다. (5자리 숫자)';
  }
}

/**
 * 구 우편번호 검증 (6자리, XXX-XXX)
 */
@ValidatorConstraint({ name: 'isOldKoreanPostalCode', async: false })
export class IsOldKoreanPostalCodeValidator implements ValidatorConstraintInterface {
  validate(value: any, _args: ValidationArguments): boolean {
    if (!value || typeof value !== 'string') {
      return false;
    }

    // 하이픈 포함/미포함 모두 허용
    const cleanedValue = value.replace(/-/g, '');

    // 6자리 숫자 체크
    if (!/^\d{6}$/.test(cleanedValue)) {
      return false;
    }

    // 구 우편번호 범위 (100-000 ~ 999-999)
    const code = parseInt(cleanedValue.substring(0, 3));
    return code >= 100 && code <= 999;
  }

  defaultMessage(_args: ValidationArguments): string {
    return '올바른 구 우편번호 형식이 아닙니다. (XXX-XXX)';
  }
}

/**
 * 우편번호 유틸리티
 */
export class PostalCodeUtil {
  /**
   * 우편번호 포맷팅
   */
  static format(postalCode: string): string {
    const cleaned = postalCode.replace(/[^0-9]/g, '');

    // 새 우편번호 (5자리)
    if (cleaned.length === 5) {
      return cleaned;
    }

    // 구 우편번호 (6자리)
    if (cleaned.length === 6) {
      return cleaned.replace(/(\d{3})(\d{3})/, '$1-$2');
    }

    return postalCode;
  }

  /**
   * 지역 추출 (우편번호 첫 2자리 기준)
   */
  static extractRegion(postalCode: string): string | null {
    const cleaned = postalCode.replace(/[^0-9]/g, '');

    if (cleaned.length < 2) {
      return null;
    }

    const prefix = cleaned.substring(0, 2);
    const regionMap: Record<string, string> = {
      // 서울특별시
      '01': '서울특별시',
      '02': '서울특별시',
      '03': '서울특별시',
      '04': '서울특별시',
      '05': '서울특별시',
      '06': '서울특별시',
      '07': '서울특별시',
      '08': '서울특별시',
      '09': '서울특별시',

      // 경기도
      '10': '경기도',
      '11': '경기도',
      '12': '경기도',
      '13': '경기도',
      '14': '경기도',
      '15': '경기도',
      '16': '경기도',
      '17': '경기도',
      '18': '경기도',

      // 인천광역시
      '21': '인천광역시',
      '22': '인천광역시',
      '23': '인천광역시',

      // 강원도
      '24': '강원도',
      '25': '강원도',
      '26': '강원도',

      // 충청남도
      '31': '충청남도',
      '32': '충청남도',
      '33': '충청남도',

      // 대전광역시
      '34': '대전광역시',
      '35': '대전광역시',

      // 세종특별자치시
      '30': '세종특별자치시',

      // 충청북도
      '27': '충청북도',
      '28': '충청북도',
      '29': '충청북도',

      // 부산광역시
      '46': '부산광역시',
      '47': '부산광역시',
      '48': '부산광역시',
      '49': '부산광역시',

      // 울산광역시
      '44': '울산광역시',
      '45': '울산광역시',

      // 대구광역시
      '41': '대구광역시',
      '42': '대구광역시',
      '43': '대구광역시',

      // 경상북도
      '36': '경상북도',
      '37': '경상북도',
      '38': '경상북도',
      '39': '경상북도',
      '40': '경상북도',

      // 경상남도
      '50': '경상남도',
      '51': '경상남도',
      '52': '경상남도',
      '53': '경상남도',

      // 전라남도
      '57': '전라남도',
      '58': '전라남도',
      '59': '전라남도',

      // 광주광역시
      '61': '광주광역시',
      '62': '광주광역시',

      // 전라북도
      '54': '전라북도',
      '55': '전라북도',
      '56': '전라북도',

      // 제주특별자치도
      '63': '제주특별자치도',
    };

    return regionMap[prefix] || null;
  }

  /**
   * 새 우편번호인지 확인
   */
  static isNewFormat(postalCode: string): boolean {
    const cleaned = postalCode.replace(/[^0-9]/g, '');
    return cleaned.length === 5;
  }

  /**
   * 구 우편번호인지 확인
   */
  static isOldFormat(postalCode: string): boolean {
    const cleaned = postalCode.replace(/[^0-9]/g, '');
    return cleaned.length === 6;
  }

  /**
   * 우편번호 타입 반환
   */
  static getType(postalCode: string): '새우편번호' | '구우편번호' | '알수없음' {
    if (this.isNewFormat(postalCode)) {
      return '새우편번호';
    }

    if (this.isOldFormat(postalCode)) {
      return '구우편번호';
    }

    return '알수없음';
  }
}
