import { Injectable } from '@nestjs/common';
import {
  BusinessNumberFormatter,
  BusinessNumberUtil,
  DateUtil,
  PasswordUtil,
  PhoneNumberFormatter,
  PhoneNumberUtil,
  PostalCodeUtil,
  ResidentNumberUtil,
} from '@example-core/validation';

import { ValidationTestDto } from './dto/validation-test.dto';

@Injectable()
export class ValidationTestService {
  validateAndFormat(dto: ValidationTestDto) {
    const result: any = {};

    if (dto.phone) {
      result.phone = {
        original: dto.phone,
        formatted: PhoneNumberFormatter.format(dto.phone),
        type: PhoneNumberUtil.getPhoneType(dto.phone),
        region: PhoneNumberUtil.getRegion(dto.phone),
      };
    }

    if (dto.mobile) {
      result.mobile = {
        original: dto.mobile,
        formatted: PhoneNumberFormatter.format(dto.mobile),
        carrier: PhoneNumberUtil.getCarrier(dto.mobile),
        international: PhoneNumberUtil.formatWithCountryCode(dto.mobile),
      };
    }

    if (dto.businessNumber) {
      result.businessNumber = {
        original: dto.businessNumber,
        formatted: BusinessNumberFormatter.formatBusinessNumber(dto.businessNumber),
        isValid: BusinessNumberUtil.validate(dto.businessNumber),
        type: BusinessNumberUtil.getBusinessType(dto.businessNumber),
        taxOffice: BusinessNumberUtil.getTaxOfficeName(dto.businessNumber),
      };
    }

    if (dto.residentNumber) {
      result.residentNumber = {
        original: dto.residentNumber,
        masked: ResidentNumberUtil.mask(dto.residentNumber),
      };
    }

    if (dto.postalCode) {
      result.postalCode = {
        original: dto.postalCode,
        formatted: PostalCodeUtil.format(dto.postalCode),
        type: dto.postalCode.length === 5 ? '새 우편번호' : '구 우편번호',
      };
    }

    if (dto.password) {
      const strength = PasswordUtil.calculateStrength(dto.password);
      result.password = {
        strength: strength.level,
        score: strength.score,
        length: dto.password.length,
        details: strength.details,
      };
    }

    if (dto.startDate && dto.endDate) {
      result.dateRange = {
        startDate: dto.startDate,
        endDate: dto.endDate,
        days: DateUtil.calculateDays(dto.startDate, dto.endDate),
        businessDays: DateUtil.calculateBusinessDays(dto.startDate, dto.endDate),
      };
    }

    return {
      validated: true,
      data: result,
      timestamp: new Date().toISOString(),
    };
  }

  formatPhoneNumber(phone: string) {
    return {
      original: phone,
      formatted: PhoneNumberFormatter.format(phone),
      withCountryCode: PhoneNumberUtil.formatWithCountryCode(phone),
      digits: PhoneNumberUtil.extractDigits(phone),
      type: PhoneNumberUtil.getPhoneType(phone),
      region: PhoneNumberUtil.getRegion(phone),
    };
  }

  validateBusinessNumber(businessNumber: string) {
    const isValid = BusinessNumberUtil.validate(businessNumber);
    return {
      businessNumber,
      isValid,
      formatted: isValid ? BusinessNumberFormatter.formatBusinessNumber(businessNumber) : null,
      type: BusinessNumberUtil.getBusinessType(businessNumber),
      taxOffice: BusinessNumberUtil.getTaxOfficeName(businessNumber),
      taxOfficeCode: BusinessNumberUtil.getTaxOfficeCode(businessNumber),
    };
  }
}
