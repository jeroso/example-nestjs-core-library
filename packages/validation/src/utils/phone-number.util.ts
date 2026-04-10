/**
 * 한국 전화번호 유틸리티
 */
export class PhoneNumberUtil {
  /**
   * 전화번호 타입 판별
   */
  static getPhoneType(phone: string): string {
    const digits = phone.replace(/\D/g, '');

    if (digits.startsWith('010')) return '휴대폰';
    if (digits.startsWith('011')) return '휴대폰(구)';
    if (digits.startsWith('016')) return '휴대폰(구)';
    if (digits.startsWith('017')) return '휴대폰(구)';
    if (digits.startsWith('018')) return '휴대폰(구)';
    if (digits.startsWith('019')) return '휴대폰(구)';

    if (digits.startsWith('02')) return '서울';
    if (digits.startsWith('031')) return '경기';
    if (digits.startsWith('032')) return '인천';
    if (digits.startsWith('033')) return '강원';
    if (digits.startsWith('041')) return '충남';
    if (digits.startsWith('042')) return '대전';
    if (digits.startsWith('043')) return '충북';
    if (digits.startsWith('044')) return '세종';
    if (digits.startsWith('051')) return '부산';
    if (digits.startsWith('052')) return '울산';
    if (digits.startsWith('053')) return '대구';
    if (digits.startsWith('054')) return '경북';
    if (digits.startsWith('055')) return '경남';
    if (digits.startsWith('061')) return '전남';
    if (digits.startsWith('062')) return '광주';
    if (digits.startsWith('063')) return '전북';
    if (digits.startsWith('064')) return '제주';

    if (digits.startsWith('070')) return '인터넷전화';
    if (digits.startsWith('050')) return '평생번호';
    if (digits.startsWith('0502')) return '기업번호';
    if (digits.startsWith('0503')) return '기업번호';
    if (digits.startsWith('0504')) return '기업번호';
    if (digits.startsWith('0505')) return '기업번호';
    if (digits.startsWith('0506')) return '기업번호';
    if (digits.startsWith('0507')) return '기업번호';
    if (digits.startsWith('0508')) return '기업번호';

    if (digits.startsWith('080')) return '수신자부담';
    if (digits.startsWith('15')) return '대표번호';
    if (digits.startsWith('16')) return '대표번호';
    if (digits.startsWith('18')) return '대표번호';

    return '기타';
  }

  /**
   * 통신사 판별 (휴대폰 번호만)
   */
  static getCarrier(mobile: string): string {
    const digits = mobile.replace(/\D/g, '');

    if (!digits.startsWith('010')) {
      return '알 수 없음';
    }

    const prefix = digits.substring(3, 7);

    // SKT
    if (prefix >= '0000' && prefix <= '0999') return 'SKT';
    if (prefix >= '1000' && prefix <= '1999') return 'SKT';
    if (prefix >= '2000' && prefix <= '2999') return 'SKT';

    // KT
    if (prefix >= '3000' && prefix <= '3999') return 'KT';
    if (prefix >= '4000' && prefix <= '4999') return 'KT';
    if (prefix >= '5000' && prefix <= '5999') return 'KT';

    // LG U+
    if (prefix >= '6000' && prefix <= '6999') return 'LG U+';
    if (prefix >= '7000' && prefix <= '7999') return 'LG U+';
    if (prefix >= '8000' && prefix <= '8999') return 'LG U+';
    if (prefix >= '9000' && prefix <= '9999') return 'LG U+';

    return '알 수 없음';
  }

  /**
   * 국제 전화번호 형식으로 변환
   */
  static formatWithCountryCode(phone: string): string {
    const digits = phone.replace(/\D/g, '');

    if (digits.startsWith('0')) {
      return '+82' + digits.substring(1);
    }

    return '+82' + digits;
  }

  /**
   * 전화번호에서 숫자만 추출
   */
  static extractDigits(phone: string): string {
    return phone.replace(/\D/g, '');
  }

  /**
   * 전화번호 마스킹
   */
  static mask(phone: string): string {
    const formatted = PhoneNumberFormatter.format(phone);
    const parts = formatted.split('-');

    if (parts.length === 3) {
      return `${parts[0]}-****-${parts[2]}`;
    } else if (parts.length === 2) {
      return `${parts[0]}-****`;
    }

    return formatted;
  }

  /**
   * 지역 정보 가져오기
   */
  static getRegion(phone: string): string | null {
    const type = this.getPhoneType(phone);

    if (type === '휴대폰' || type === '인터넷전화' || type === '기타') {
      return null;
    }

    return type;
  }
}

/**
 * PhoneNumberFormatter를 import하기 위한 순환 참조 방지
 */
import { PhoneNumberFormatter } from '../validators/korean-phone.validator';
