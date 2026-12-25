export interface PageQuery {
  page: number;  // 1-based
  limit: number;
}

export interface PageResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
