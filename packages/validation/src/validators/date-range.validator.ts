import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

export interface DateRangeOptions {
  min?: Date | string;
  max?: Date | string;
  allowFuture?: boolean;
  allowPast?: boolean;
  workingDaysOnly?: boolean;
  excludeWeekends?: boolean;
  excludeHolidays?: boolean;
  timezone?: string;
}

@ValidatorConstraint({ name: 'isDateRange', async: false })
export class IsDateRangeValidator implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments): boolean {
    if (!value) {
      return false;
    }

    const date = this.parseDate(value);
    if (!date || isNaN(date.getTime())) {
      return false;
    }

    const options: DateRangeOptions = args.constraints?.[0] || {};

    // 최소 날짜 검증
    if (options.min) {
      const minDate = this.parseDate(options.min);
      if (minDate && date < minDate) {
        return false;
      }
    }

    // 최대 날짜 검증
    if (options.max) {
      const maxDate = this.parseDate(options.max);
      if (maxDate && date > maxDate) {
        return false;
      }
    }

    const now = new Date();

    // 미래 날짜 허용 여부
    if (options.allowFuture === false && date > now) {
      return false;
    }

    // 과거 날짜 허용 여부
    if (options.allowPast === false && date < now) {
      return false;
    }

    // 주말 제외
    if (options.excludeWeekends && this.isWeekend(date)) {
      return false;
    }

    // 평일만 허용
    if (options.workingDaysOnly && !this.isWorkingDay(date)) {
      return false;
    }

    // 공휴일 제외
    if (options.excludeHolidays && this.isKoreanHoliday(date)) {
      return false;
    }

    return true;
  }

  defaultMessage(args: ValidationArguments): string {
    const options: DateRangeOptions = args.constraints?.[0] || {};
    const messages = [];

    if (options.min) {
      messages.push(`${this.formatDate(options.min)} 이후`);
    }

    if (options.max) {
      messages.push(`${this.formatDate(options.max)} 이전`);
    }

    if (options.allowFuture === false) {
      messages.push('과거 날짜만 허용');
    }

    if (options.allowPast === false) {
      messages.push('미래 날짜만 허용');
    }

    if (options.workingDaysOnly) {
      messages.push('평일만 허용');
    }

    if (options.excludeWeekends) {
      messages.push('주말 제외');
    }

    if (options.excludeHolidays) {
      messages.push('공휴일 제외');
    }

    return messages.length > 0
      ? `날짜는 다음 조건을 만족해야 합니다: ${messages.join(', ')}`
      : '올바른 날짜 형식이 아닙니다.';
  }

  private parseDate(value: any): Date | null {
    if (value instanceof Date) {
      return value;
    }

    if (typeof value === 'string') {
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    }

    if (typeof value === 'number') {
      return new Date(value);
    }

    return null;
  }

  private formatDate(value: Date | string): string {
    const date = this.parseDate(value);
    if (!date) return '';

    return date.toLocaleDateString('ko-KR');
  }

  private isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6; // 일요일(0) 또는 토요일(6)
  }

  private isWorkingDay(date: Date): boolean {
    return !this.isWeekend(date) && !this.isKoreanHoliday(date);
  }

  private isKoreanHoliday(date: Date): boolean {
    const month = date.getMonth() + 1;
    const day = date.getDate();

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

    return fixedHolidays.some((holiday) => holiday.month === month && holiday.day === day);

    // 실제 구현에서는 음력 공휴일(설날, 추석 등)도 포함해야 함
  }
}

/**
 * 날짜 기간 검증
 */
@ValidatorConstraint({ name: 'isDatePeriod', async: false })
export class IsDatePeriodValidator implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments): boolean {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const { startDate, endDate } = value;

    if (!startDate || !endDate) {
      return false;
    }

    const start = this.parseDate(startDate);
    const end = this.parseDate(endDate);

    if (!start || !end) {
      return false;
    }

    // 시작일이 종료일보다 늦으면 안됨
    if (start > end) {
      return false;
    }

    const options = args.constraints?.[0] || {};

    // 최대 기간 검증
    if (options.maxDuration) {
      const diffDays = this.getDaysDifference(start, end);
      if (diffDays > options.maxDuration) {
        return false;
      }
    }

    // 최소 기간 검증
    if (options.minDuration) {
      const diffDays = this.getDaysDifference(start, end);
      if (diffDays < options.minDuration) {
        return false;
      }
    }

    return true;
  }

  defaultMessage(_args: ValidationArguments): string {
    return '시작일은 종료일보다 이전이어야 합니다.';
  }

  private parseDate(value: any): Date | null {
    if (value instanceof Date) {
      return value;
    }

    if (typeof value === 'string') {
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    }

    return null;
  }

  private getDaysDifference(start: Date, end: Date): number {
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
}

/**
 * 날짜 유틸리티
 */
export class DateUtil {
  /**
   * 날짜 포맷팅
   */
  static format(date: Date | string, format: string = 'YYYY-MM-DD'): string {
    const d = typeof date === 'string' ? new Date(date) : date;

    if (isNaN(d.getTime())) {
      return '';
    }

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
   * 날짜 차이 계산
   */
  static getDifference(
    date1: Date,
    date2: Date,
    unit: 'days' | 'hours' | 'minutes' | 'seconds' = 'days',
  ): number {
    const diff = Math.abs(date1.getTime() - date2.getTime());

    switch (unit) {
      case 'days':
        return Math.floor(diff / (1000 * 60 * 60 * 24));
      case 'hours':
        return Math.floor(diff / (1000 * 60 * 60));
      case 'minutes':
        return Math.floor(diff / (1000 * 60));
      case 'seconds':
        return Math.floor(diff / 1000);
      default:
        return diff;
    }
  }

  /**
   * 날짜 더하기/빼기
   */
  static addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  static addMonths(date: Date, months: number): Date {
    const result = new Date(date);
    result.setMonth(result.getMonth() + months);
    return result;
  }

  static addYears(date: Date, years: number): Date {
    const result = new Date(date);
    result.setFullYear(result.getFullYear() + years);
    return result;
  }

  /**
   * 영업일 계산
   */
  static addBusinessDays(date: Date, days: number): Date {
    const result = new Date(date);
    let addedDays = 0;

    while (addedDays < days) {
      result.setDate(result.getDate() + 1);

      if (this.isBusinessDay(result)) {
        addedDays++;
      }
    }

    return result;
  }

  /**
   * 영업일 여부 확인
   */
  static isBusinessDay(date: Date): boolean {
    const day = date.getDay();
    return day !== 0 && day !== 6; // 주말 제외
  }

  /**
   * 한국 공휴일 여부 확인
   */
  static isKoreanHoliday(date: Date): boolean {
    const month = date.getMonth() + 1;
    const day = date.getDate();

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

    return fixedHolidays.some((holiday) => holiday.month === month && holiday.day === day);
  }

  /**
   * 나이 계산
   */
  static calculateAge(birthDate: Date | string): number {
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
   * 만 나이 계산 (한국식)
   */
  static calculateKoreanAge(birthDate: Date | string): number {
    const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
    const today = new Date();

    return today.getFullYear() - birth.getFullYear() + 1;
  }
}
