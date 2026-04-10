import { AsyncLocalStorage } from 'async_hooks';
import { Injectable } from '@nestjs/common';

export interface CorrelationContext {
  correlationId: string;
  requestId?: string;
}

@Injectable()
export class CorrelationService {
  private readonly als = new AsyncLocalStorage<CorrelationContext>();

  run<T>(context: CorrelationContext, callback: () => T): T {
    return this.als.run(context, callback);
  }

  getContext(): CorrelationContext | undefined {
    return this.als.getStore();
  }

  getCorrelationId(): string | undefined {
    return this.als.getStore()?.correlationId;
  }

  getRequestId(): string | undefined {
    return this.als.getStore()?.requestId;
  }
}
