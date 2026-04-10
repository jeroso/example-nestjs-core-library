/**
 * 사업자등록번호 유틸리티
 */
export class BusinessNumberUtil {
  /**
   * 사업자 유형 판별
   */
  static getBusinessType(businessNumber: string): string {
    const cleaned = businessNumber.replace(/\D/g, '');

    if (cleaned.length !== 10) {
      return '알 수 없음';
    }

    const typeCode = parseInt(cleaned.substring(3, 5));

    if (typeCode >= 1 && typeCode <= 79) return '개인사업자';
    if (typeCode >= 80 && typeCode <= 89) return '법인사업자';
    if (typeCode === 90) return '과세 법인사업자';
    if (typeCode >= 91 && typeCode <= 95) return '면세 법인사업자';
    if (typeCode >= 96 && typeCode <= 97) return '기타 법인사업자';
    if (typeCode === 98) return '외국 법인사업자';
    if (typeCode === 99) return '비영리 법인사업자';

    return '기타';
  }

  /**
   * 관할 세무서 지역 코드 추출
   */
  static getTaxOfficeCode(businessNumber: string): string {
    const cleaned = businessNumber.replace(/\D/g, '');

    if (cleaned.length !== 10) {
      return '';
    }

    return cleaned.substring(0, 3);
  }

  /**
   * 사업자등록번호 마스킹
   */
  static mask(businessNumber: string): string {
    const cleaned = businessNumber.replace(/\D/g, '');

    if (cleaned.length !== 10) {
      return businessNumber;
    }

    return `${cleaned.substring(0, 3)}-**-*****`;
  }

  /**
   * 사업자등록번호 유효성 검사
   */
  static validate(businessNumber: string): boolean {
    const cleaned = businessNumber.replace(/\D/g, '');

    if (!/^\d{10}$/.test(cleaned)) {
      return false;
    }

    const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
    let sum = 0;

    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleaned[i]) * weights[i];
    }

    sum += Math.floor((parseInt(cleaned[8]) * 5) / 10);
    const checkDigit = (10 - (sum % 10)) % 10;

    return checkDigit === parseInt(cleaned[9]);
  }

  /**
   * 법인등록번호 유효성 검사
   */
  static validateCorporate(corporateNumber: string): boolean {
    const cleaned = corporateNumber.replace(/\D/g, '');

    if (!/^\d{13}$/.test(cleaned)) {
      return false;
    }

    const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
    let sum = 0;

    for (let i = 0; i < 12; i++) {
      let temp = parseInt(cleaned[i]) * weights[i];
      if (temp >= 10) {
        temp = Math.floor(temp / 10) + (temp % 10);
      }
      sum += temp;
    }

    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit === parseInt(cleaned[12]);
  }

  /**
   * 법인등록번호 마스킹
   */
  static maskCorporate(corporateNumber: string): string {
    const cleaned = corporateNumber.replace(/\D/g, '');

    if (cleaned.length !== 13) {
      return corporateNumber;
    }

    return `${cleaned.substring(0, 6)}-*******`;
  }

  /**
   * 관할 세무서명 반환 (주요 지역만)
   */
  static getTaxOfficeName(businessNumber: string): string {
    const code = this.getTaxOfficeCode(businessNumber);

    const taxOffices: { [key: string]: string } = {
      '101': '서울 종로',
      '104': '서울 중부',
      '105': '서울 남대문',
      '106': '서울 용산',
      '107': '서울 성동',
      '108': '서울 동대문',
      '109': '서울 성북',
      '110': '서울 도봉',
      '111': '서울 은평',
      '112': '서울 서대문',
      '113': '서울 마포',
      '114': '서울 구로',
      '115': '서울 영등포',
      '116': '서울 강서',
      '117': '서울 양천',
      '118': '서울 관악',
      '119': '서울 강남',
      '120': '서울 서초',
      '121': '서울 송파',
      '122': '서울 강동',
      '123': '서울 중랑',
      '124': '서울 노원',
      '125': '서울 금천',
      '206': '부산 중부',
      '207': '부산 서부',
      '208': '부산 남부',
      '209': '부산 동부',
      '210': '부산 북부',
      '212': '부산 해운대',
      '214': '인천 중부',
      '215': '인천 남부',
      '216': '인천 북부',
      '217': '인천 서부',
      '219': '경기 수원',
      '220': '경기 성남',
      '221': '경기 의정부',
      '222': '경기 안양',
      '223': '경기 부천',
      '224': '경기 광명',
      '225': '경기 평택',
      '226': '경기 동두천',
      '227': '경기 안산',
      '228': '경기 고양',
      '229': '경기 과천',
      '230': '경기 구리',
      '234': '경기 시흥',
      '251': '대구 중부',
      '252': '대구 동부',
      '253': '대구 서부',
      '254': '대구 남부',
      '255': '대구 북부',
      '261': '광주 동부',
      '262': '광주 서부',
      '263': '광주 북부',
      '271': '대전 중부',
      '272': '대전 서부',
      '273': '대전 북부',
      '274': '대전 남부',
      '281': '울산 중부',
      '282': '울산 북부',
      '283': '울산 남부',
      '612': '제주',
    };

    return taxOffices[code] || '알 수 없음';
  }
}
