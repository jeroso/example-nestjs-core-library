import { registerDecorator, ValidationOptions } from 'class-validator';

import {
  IsKoreanPhoneValidator,
  IsKoreanMobileValidator,
} from '../validators/korean-phone.validator';

/**
 * 한국 전화번호 검증 데코레이터
 */
export function IsKoreanPhone(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isKoreanPhone',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsKoreanPhoneValidator,
    });
  };
}

/**
 * 한국 휴대폰 번호 검증 데코레이터
 */
export function IsKoreanMobile(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isKoreanMobile',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsKoreanMobileValidator,
    });
  };
}
