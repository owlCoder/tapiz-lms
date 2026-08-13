function assertPositiveInteger(limit: number): void {
  if (!Number.isInteger(limit) || limit <= 0) {
    throw new RangeError(`Concurrency limit must be a positive integer; received ${String(limit)}`);
  }
}

/**
 * Runs `fn` over `items` with at most `limit` calls in flight at once.
 * Use for per-subject/per-entity fan-out fetches so the number of simultaneous
 * requests doesn't scale unbounded with how many subjects/items a user has
 * (the API backend holds one DB connection per serverless invocation, so
 * unbounded parallel fan-out can exhaust the connection pool).
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  assertPositiveInteger(limit);
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await fn(items[index], index);
    }
  }

  const workerCount = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workerCount }, worker));

  return results;
}

/**
 * Returns a `run` function that throttles how many calls made through it are
 * in flight at once, regardless of when/where each call is scheduled from.
 * Useful for bounding concurrency across independently-scheduled callers,
 * e.g. per-subject `queryFn`s registered via `useQueries`.
 */
export function createConcurrencyLimiter(limit: number) {
  assertPositiveInteger(limit);
  let active = 0;
  const queue: (() => void)[] = [];

  function next() {
    if (active >= limit) return;
    const task = queue.shift();
    if (!task) return;
    active++;
    task();
  }

  return function run<R>(fn: () => Promise<R>): Promise<R> {
    return new Promise((resolve, reject) => {
      queue.push(() => {
        fn().then(resolve, reject).finally(() => {
          active--;
          next();
        });
      });
      next();
    });
  };
}
