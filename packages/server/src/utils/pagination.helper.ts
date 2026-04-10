import { PaginatedResponseDto } from '../dto/response.dto';

export class PaginationHelper {
  static paginate<T>(
    items: T[],
    totalItems: number,
    page: number,
    limit: number,
    route?: string,
  ): PaginatedResponseDto<T> {
    return new PaginatedResponseDto(items, page, limit, totalItems, route);
  }

  static calculateOffset(page: number, limit: number): number {
    return (page - 1) * limit;
  }

  static calculateTotalPages(totalItems: number, limit: number): number {
    return Math.ceil(totalItems / limit);
  }

  static validatePaginationParams(page: number, limit: number): void {
    if (page < 1) {
      throw new Error('Page must be greater than 0');
    }
    if (limit < 1) {
      throw new Error('Limit must be greater than 0');
    }
    if (limit > 100) {
      throw new Error('Limit must not exceed 100');
    }
  }
}
