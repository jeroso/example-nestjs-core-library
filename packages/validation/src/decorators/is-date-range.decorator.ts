import { registerDecorator, ValidationOptions } from 'class-validator';

import {
  IsDateRangeValidator,
  IsDatePeriodValidator,
  DateRangeOptions,
} from '../validators/date-range.validator';

/**
 * 날짜 범위 검증 데코레이터
 */
export function IsDateRange(options?: DateRangeOptions, validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isDateRange',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [options],
      validator: IsDateRangeValidator,
    });
  };
}

/**
 * 날짜 기간 검증 데코레이터 (시작일-종료일)
 */
export function IsDatePeriod(
  options?: { minDuration?: number; maxDuration?: number },
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isDatePeriod',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [options],
      validator: IsDatePeriodValidator,
    });
  };
}
