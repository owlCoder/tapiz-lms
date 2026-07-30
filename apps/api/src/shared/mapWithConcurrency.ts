/**
 * Map over `items` calling `fn` concurrently, but never with more than `limit`
 * in flight at once. Preserves input order in the returned array (same
 * contract as `Promise.all(items.map(fn))`), just throttled.
 *
 * Use this instead of `Promise.all(items.map(fn))` whenever `items.length` is
 * unbounded/user-controlled and `fn` does a DB write — this API runs on
 * Vercel serverless where each warm instance holds a `pg.Pool` with `max: 1`,
 * so firing N concurrent writes from one invocation can starve the shared
 * connection pool.
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await fn(items[index], index);
    }
  }

  const workerCount = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return results;
}

/**
 * `mapWithConcurrency` with `Promise.allSettled` semantics instead of `Promise.all`.
 *
 * Reach for this when replacing an unbounded `Promise.allSettled` fan-out: bounding it with
 * `mapWithConcurrency` alone silently converts one item's rejection into the loss of every result,
 * because `Promise.all` rejects on the first failure. Both digest crons need per-recipient isolation
 * (one assistant's broken report must not mean nobody gets mail), so the wrapper lives here rather
 * than being written out again in each caller.
 */
export async function mapSettledWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  return mapWithConcurrency(items, limit, async (item, index) => {
    try {
      return { status: "fulfilled", value: await fn(item, index) } as PromiseSettledResult<R>;
    } catch (reason) {
      return { status: "rejected", reason } as PromiseSettledResult<R>;
    }
  });
}
