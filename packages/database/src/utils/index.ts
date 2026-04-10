import { PaginationOptions, PaginationResult } from '../interfaces';

export * from './database-url.builder';

/**
 * 페이지네이션 헬퍼
 */
export class PaginationHelper {
  /**
   * 페이지네이션 적용
   */
  static async paginate<T>(
    model: any,
    options: PaginationOptions & { where?: any; include?: any },
  ): Promise<PaginationResult<T>> {
    const { page, limit, sortBy, sortOrder, where, include } = options;

    const skip = (page - 1) * limit;
    const orderBy = sortBy ? { [sortBy]: sortOrder || 'asc' } : undefined;

    const [totalItems, items] = await Promise.all([
      model.count({ where }),
      model.findMany({
        where,
        include,
        skip,
        take: limit,
        orderBy,
      }),
    ]);

    return {
      items,
      meta: {
        totalItems,
        itemCount: items.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalItems / limit),
        currentPage: page,
      },
    };
  }

  /**
   * 커서 기반 페이지네이션
   */
  static async paginateWithCursor<T>(
    model: any,
    options: {
      cursor?: { id: string };
      take?: number;
      where?: any;
      include?: any;
      orderBy?: any;
    },
  ): Promise<{
    items: T[];
    nextCursor?: { id: string };
  }> {
    const { cursor, take = 20, where, include, orderBy } = options;

    const items = await model.findMany({
      where,
      include,
      take: take + 1,
      cursor,
      orderBy: orderBy || { createdAt: 'desc' },
    });

    let nextCursor = undefined;
    if (items.length > take) {
      const lastItem = items.pop();
      nextCursor = { id: lastItem.id };
    }

    return {
      items,
      nextCursor,
    };
  }
}

/**
 * 배치 작업 헬퍼
 */
export class BatchHelper {
  /**
   * 배치 처리 (청크 단위)
   */
  static async processBatch<T, R>(
    items: T[],
    processor: (batch: T[]) => Promise<R[]>,
    batchSize = 100,
  ): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await processor(batch);
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * 병렬 배치 처리
   */
  static async processParallelBatch<T, R>(
    items: T[],
    processor: (item: T) => Promise<R>,
    concurrency = 10,
  ): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += concurrency) {
      const batch = items.slice(i, i + concurrency);
      const batchPromises = batch.map(processor);
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
    }

    return results;
  }
}
