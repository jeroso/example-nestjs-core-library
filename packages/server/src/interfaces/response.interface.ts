export interface IApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  timestamp: string;
  path?: string;
  duration?: number;
}

export interface IApiListResponse<T> extends IApiResponse<T[]> {
  count: number;
  total?: number;
}

export interface IApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
  path?: string;
}
