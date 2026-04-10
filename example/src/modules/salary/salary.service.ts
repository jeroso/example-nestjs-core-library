import { Injectable } from '@nestjs/common';
import { LoggerService } from '@example-core/logger';

export interface SalaryInfo {
  employeeId: string;
  salary: number;
  currency: string;
  effectiveDate: string;
}

export interface DepartmentStats {
  departmentId: string;
  average: number;
  min: number;
  max: number;
  total: number;
}

@Injectable()
export class SalaryService {
  constructor(private readonly logger: LoggerService) {
    this.logger.setContext('SalaryService');
  }

  getSalaryByEmployeeId(employeeId: string): SalaryInfo {
    this.logger.info('직원 연봉 조회 시작', { employeeId });

    // 실제로는 DB에서 조회
    const salaryInfo = {
      employeeId,
      salary: 50000000,
      currency: 'KRW',
      effectiveDate: '2024-01-01',
    };

    this.logger.info('직원 연봉 조회 완료', {
      employeeId,
      currency: salaryInfo.currency,
    });

    return salaryInfo;
  }

  getDepartmentStats(departmentId: string): DepartmentStats {
    this.logger.trace('부서별 연봉 통계 조회 시작', { departmentId });

    // 실제로는 DB에서 집계
    const stats = {
      departmentId,
      average: 45000000,
      min: 30000000,
      max: 80000000,
      total: 450000000,
    };

    this.logger.trace('부서별 연봉 통계 조회 완료', {
      departmentId,
      employeeCount: 10,
      average: stats.average,
    });

    return stats;
  }
}
