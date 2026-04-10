import { registerDecorator, ValidationOptions } from 'class-validator';

import {
  IsStrongPasswordValidator,
  PasswordStrengthOptions,
} from '../validators/password.validator';

/**
 * 강력한 비밀번호 검증 데코레이터
 */
export function IsStrongPassword(
  options?: PasswordStrengthOptions,
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isStrongPassword',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [options],
      validator: IsStrongPasswordValidator,
    });
  };
}
