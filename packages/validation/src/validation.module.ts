import { Module, Global } from '@nestjs/common';

import {
  IsKoreanPhoneValidator,
  IsKoreanMobileValidator,
} from './validators/korean-phone.validator';
import {
  IsBusinessNumberValidator,
  IsCorporateNumberValidator,
} from './validators/business-number.validator';
import {
  IsResidentNumberValidator,
  IsForeignerNumberValidator,
} from './validators/resident-number.validator';
import { IsKoreanPostalCodeValidator } from './validators/postal-code.validator';
import { IsStrongPasswordValidator } from './validators/password.validator';
import { IsDateRangeValidator, IsDatePeriodValidator } from './validators/date-range.validator';

const validators = [
  IsKoreanPhoneValidator,
  IsKoreanMobileValidator,
  IsBusinessNumberValidator,
  IsCorporateNumberValidator,
  IsResidentNumberValidator,
  IsForeignerNumberValidator,
  IsKoreanPostalCodeValidator,
  IsStrongPasswordValidator,
  IsDateRangeValidator,
  IsDatePeriodValidator,
];

@Global()
@Module({
  providers: validators,
  exports: validators,
})
export class ValidationModule {}
