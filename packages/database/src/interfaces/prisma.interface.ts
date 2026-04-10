/**
 * PrismaClient 인터페이스
 * 실제 PrismaClient가 구현해야 하는 메서드들
 */
export interface PrismaClientInterface {
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
  $on?(event: string, callback: (e: any) => void): void;
  $use?(middleware: (params: any, next: (params: any) => Promise<any>) => Promise<any>): void;
  $transaction?(arg: any, options?: any): Promise<any>;
  $queryRaw?(query: TemplateStringsArray, ...args: any[]): Promise<any>;
  $executeRaw?(query: TemplateStringsArray, ...args: any[]): Promise<any>;
  [key: string]: any; // 모델 접근을 위한 인덱스 시그니처
}
