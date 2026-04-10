import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@example-core/server';

import { ValidationTestService } from './validation-test.service';
import { ValidationTestDto } from './dto/validation-test.dto';
import { FormatPhoneDto } from './dto/format-phone.dto';
import { ValidateBusinessDto } from './dto/validate-business.dto';

@ApiTags('검증 테스트')
@Controller('validation-test')
export class ValidationTestController {
  constructor(private readonly validationTestService: ValidationTestService) {}

  @Public()
  @Post('validate')
  @ApiOperation({ summary: '한국 특화 검증 테스트 (모든 기능)' })
  async validateKoreanData(@Body() dto: ValidationTestDto) {
    return this.validationTestService.validateAndFormat(dto);
  }

  @Public()
  @Post('format-phone')
  @ApiOperation({ summary: '전화번호 포맷팅 (검증 포함)' })
  async formatPhoneNumber(@Body() dto: FormatPhoneDto) {
    return this.validationTestService.formatPhoneNumber(dto.phone);
  }

  @Public()
  @Post('validate-business')
  @ApiOperation({ summary: '사업자등록번호 검증' })
  async validateBusiness(@Body() dto: ValidateBusinessDto) {
    return this.validationTestService.validateBusinessNumber(dto.businessNumber);
  }
}
