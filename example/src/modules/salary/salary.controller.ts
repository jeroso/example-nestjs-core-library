import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Permissions } from '@example-core/server';

import { SalaryService } from './salary.service';

@ApiTags('권한 테스트(Role과 관련 없음)')
@Controller('salary')
export class SalaryController {
  constructor(private readonly salaryService: SalaryService) {}

  @Get(':employeeId')
  @Permissions('salary:read') // 연봉 조회 권한이 있는 사용자만 접근 가능
  @ApiOperation({ summary: '직원 연봉 정보 조회 (salary:read 권한 필요)' })
  @ApiResponse({ status: 200, description: '연봉 정보 반환' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  getSalary(@Param('employeeId') employeeId: string) {
    return this.salaryService.getSalaryByEmployeeId(employeeId);
  }

  @Get('department/:departmentId')
  @Permissions('salary:read', 'salary:report') // 여러 권한 중 하나라도 있으면 접근 가능
  @ApiOperation({ summary: '부서별 연봉 통계 (salary:read 또는 salary:report 권한 필요)' })
  @ApiResponse({ status: 200, description: '부서별 연봉 통계' })
  @ApiResponse({ status: 403, description: '권한 없음' })
  getDepartmentSalaryStats(@Param('departmentId') departmentId: string) {
    return this.salaryService.getDepartmentStats(departmentId);
  }
}
