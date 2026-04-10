import { registerDecorator, ValidationOptions } from 'class-validator';

import {
  IsResidentNumberValidator,
  IsForeignerNumberValidator,
} from '../validators/resident-number.validator';

/**
 * 주민등록번호 검증 데코레이터
 * 주의: 개인정보 보호를 위해 실제 서비스에서는 마스킹된 형태로만 사용 권장
 */
export function IsResidentNumber(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isResidentNumber',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsResidentNumberValidator,
    });
  };
}

/**
 * 외국인등록번호 검증 데코레이터
 */
export function IsForeignerNumber(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isForeignerNumber',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: IsForeignerNumberValidator,
    });
  };
}
