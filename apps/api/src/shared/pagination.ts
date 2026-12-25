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

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 50;

export function parsePageQuery(page?: string, limit?: string): PageQuery {
  const p = Math.max(1, parseInt(page ?? "1", 10) || 1);
  const l = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit ?? String(DEFAULT_LIMIT), 10) || DEFAULT_LIMIT));
  return { page: p, limit: l };
}
