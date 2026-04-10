/**
 * 날짜 유틸리티
 */
export class DateUtil {
  /**
   * 두 날짜 사이의 일수 계산
   */
  static calculateDays(startDate: string | Date, endDate: string | Date): number {
    const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

    const diff = end.getTime() - start.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  /**
   * 두 날짜 사이의 영업일수 계산 (주말 제외)
   */
  static calculateBusinessDays(startDate: string | Date, endDate: string | Date): number {
    const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

    let count = 0;
    const current = new Date(start);

    while (current <= end) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) {
        // 일요일(0), 토요일(6) 제외
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }

  /**
   * 한국 공휴일 여부 확인
   */
  static isKoreanHoliday(date: string | Date): boolean {
    const d = typeof date === 'string' ? new Date(date) : date;
    const month = d.getMonth() + 1;
    const day = d.getDate();

    // 고정 공휴일
    const fixedHolidays = [
      { month: 1, day: 1 }, // 신정
      { month: 3, day: 1 }, // 삼일절
      { month: 5, day: 5 }, // 어린이날
      { month: 6, day: 6 }, // 현충일
      { month: 8, day: 15 }, // 광복절
      { month: 10, day: 3 }, // 개천절
      { month: 10, day: 9 }, // 한글날
      { month: 12, day: 25 }, // 크리스마스
    ];

    return fixedHolidays.some((h) => h.month === month && h.day === day);
  }

  /**
   * 날짜 포맷팅
   */
  static format(date: string | Date, format: string = 'YYYY-MM-DD'): string {
    const d = typeof date === 'string' ? new Date(date) : date;

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');

    return format
      .replace('YYYY', String(year))
      .replace('MM', month)
      .replace('DD', day)
      .replace('HH', hours)
      .replace('mm', minutes)
      .replace('ss', seconds);
  }

  /**
   * 상대적 시간 표현
   */
  static getRelativeTime(date: string | Date): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const diffInSeconds = Math.floor(diff / 1000);
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInSeconds < 60) {
      return '방금 전';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}분 전`;
    } else if (diffInHours < 24) {
      return `${diffInHours}시간 전`;
    } else if (diffInDays < 7) {
      return `${diffInDays}일 전`;
    } else if (diffInDays < 30) {
      return `${Math.floor(diffInDays / 7)}주 전`;
    } else if (diffInDays < 365) {
      return `${Math.floor(diffInDays / 30)}개월 전`;
    } else {
      return `${Math.floor(diffInDays / 365)}년 전`;
    }
  }

  /**
   * 나이 계산
   */
  static calculateAge(birthDate: string | Date): number {
    const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
    const today = new Date();

    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }

    return age;
  }

  /**
   * 한국 나이 계산
   */
  static calculateKoreanAge(birthDate: string | Date): number {
    const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
    const today = new Date();

    return today.getFullYear() - birth.getFullYear() + 1;
  }

  /**
   * 날짜 유효성 검사
   */
  static isValidDate(date: string): boolean {
    const d = new Date(date);
    return !isNaN(d.getTime());
  }

  /**
   * 주말 여부 확인
   */
  static isWeekend(date: string | Date): boolean {
    const d = typeof date === 'string' ? new Date(date) : date;
    const day = d.getDay();
    return day === 0 || day === 6;
  }

  /**
   * 평일 여부 확인
   */
  static isWeekday(date: string | Date): boolean {
    return !this.isWeekend(date);
  }
}
