export interface IPaginationOptions {
  page: number;
  limit: number;
  route?: string;
}

export interface IPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface IPaginationLinks {
  first?: string;
  previous?: string;
  current: string;
  next?: string;
  last?: string;
}

export interface IPaginatedResult<T> {
  items: T[];
  meta: IPaginationMeta;
  links?: IPaginationLinks;
}
