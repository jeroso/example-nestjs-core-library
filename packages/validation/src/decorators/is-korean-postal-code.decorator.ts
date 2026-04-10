import { registerDecorator, ValidationOptions } from 'class-validator';

import {
  IsKoreanPostalCodeValidator,
  IsOldKoreanPostalCodeValidator,
} from '../validators/postal-code.validator';

/**
 * 한국 우편번호 검증 데코레이터 (새 우편번호 5자리)
 */
export function IsKoreanPostalCode(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isKoreanPostalCode',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsKoreanPostalCodeValidator,
    });
  };
}

/**
 * 구 우편번호 검증 데코레이터 (6자리, XXX-XXX)
 */
export function IsOldKoreanPostalCode(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isOldKoreanPostalCode',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsOldKoreanPostalCodeValidator,
    });
  };
}
