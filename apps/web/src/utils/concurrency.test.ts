import { describe, expect, it, vi } from "vitest";
import { createConcurrencyLimiter, mapWithConcurrency } from "./concurrency";

describe("concurrency helpers", () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1.5])(
    "rejects invalid map limits before scheduling work (%s)",
    async (limit) => {
      const fn = vi.fn(async (item: number) => item);

      await expect(mapWithConcurrency([1, 2], limit, fn)).rejects.toThrow(RangeError);
      expect(fn).not.toHaveBeenCalled();
    },
  );

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1.5])(
    "rejects invalid limiter limits at construction (%s)",
    (limit) => {
      expect(() => createConcurrencyLimiter(limit)).toThrow(RangeError);
    },
  );

  it("preserves input order while respecting a valid map limit", async () => {
    const result = await mapWithConcurrency([1, 2, 3], 2, async (item) => {
      await Promise.resolve();
      return item * 2;
    });

    expect(result).toEqual([2, 4, 6]);
  });

  it("runs queued limiter work after an active task settles", async () => {
    const run = createConcurrencyLimiter(1);
    const calls: number[] = [];

    const first = run(async () => {
      calls.push(1);
      await Promise.resolve();
      return 1;
    });
    const second = run(async () => {
      calls.push(2);
      return 2;
    });

    await expect(Promise.all([first, second])).resolves.toEqual([1, 2]);
    expect(calls).toEqual([1, 2]);
  });
});
