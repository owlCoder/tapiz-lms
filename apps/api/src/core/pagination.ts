import type { FindManyOptions, ObjectLiteral, Repository } from "typeorm";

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

/**
 * Parse and clamp ?page= and ?limit= query params.
 * Always returns safe, in-range integers — callers never need to guard against NaN.
 */
export function parsePageQuery(page?: string, limit?: string): PageQuery {
  const p = Math.max(1, parseInt(page ?? "1", 10) || 1);
  const l = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit ?? String(DEFAULT_LIMIT), 10) || DEFAULT_LIMIT));
  return { page: p, limit: l };
}

/**
 * Execute a paginated TypeORM find and wrap the result in a PageResult envelope.
 * Pass any additional FindManyOptions (where, order, relations, select) via `options`.
 *
 * @example
 *   return paginateQuery(this.repo, { page: 1, limit: 50 }, {
 *     where: { isActive: true },
 *     order: { lastName: "ASC" },
 *   });
 */
export async function paginateQuery<T extends ObjectLiteral>(
  repo: Repository<T>,
  query: PageQuery,
  options: Omit<FindManyOptions<T>, "take" | "skip"> = {},
): Promise<PageResult<T>> {
  const { page, limit } = query;
  const [data, total] = await repo.findAndCount({
    ...options,
    take: limit,
    skip: (page - 1) * limit,
  });
  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
