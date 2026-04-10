import { registerDecorator, ValidationOptions } from 'class-validator';

import {
  IsBusinessNumberValidator,
  IsCorporateNumberValidator,
} from '../validators/business-number.validator';

/**
 * 사업자등록번호 검증 데코레이터
 */
export function IsBusinessNumber(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isBusinessNumber',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsBusinessNumberValidator,
    });
  };
}

/**
 * 법인등록번호 검증 데코레이터
 */
export function IsCorporateNumber(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isCorporateNumber',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsCorporateNumberValidator,
    });
  };
}
