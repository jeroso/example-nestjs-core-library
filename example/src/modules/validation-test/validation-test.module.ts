import { Module } from '@nestjs/common';

import { ValidationTestController } from './validation-test.controller';
import { ValidationTestService } from './validation-test.service';

@Module({
  controllers: [ValidationTestController],
  providers: [ValidationTestService],
})
export class ValidationTestModule {}
