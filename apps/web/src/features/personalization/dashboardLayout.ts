import { z } from "zod";

/** What a user changed on one dashboard. Empty arrays and `null` shortcuts mean "as designed". */
export const dashboardLayoutSchema = z.object({
  order: z.array(z.string().max(60)).max(40).default([]),
  hidden: z.array(z.string().max(60)).max(40).default([]),
  shortcuts: z.array(z.string().max(200)).max(30).nullable().default(null),
});
export type DashboardLayout = z.infer<typeof dashboardLayoutSchema>;

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = { order: [], hidden: [], shortcuts: null };

/**
 * Applies the stored order to the sections the page offers today. Stored ids that no longer exist
 * are dropped; sections added since the user last customized keep their designed position
 * relative to the section before them, so a new card does not silently land at the bottom.
 */
export function resolveSectionOrder(available: string[], stored: string[]): string[] {
  const known = stored.filter((id, index) => available.includes(id) && stored.indexOf(id) === index);
  const result = [...known];
  available.forEach((id, index) => {
    if (result.includes(id)) return;
    const previous = available.slice(0, index).reverse().find((candidate) => result.includes(candidate));
    result.splice(previous ? result.indexOf(previous) + 1 : 0, 0, id);
  });
  return result;
}

/** Moves one id up (-1) or down (+1) inside an already resolved order. */
export function moveSection(order: string[], id: string, direction: -1 | 1): string[] {
  const from = order.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= order.length) return order;
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** The shortcut ids to show: the user's choice when it still resolves, otherwise the defaults. */
export function resolveShortcutIds(available: string[], defaults: string[], stored: string[] | null, max: number): string[] {
  const source = stored ?? defaults;
  return source.filter((id, index) => available.includes(id) && source.indexOf(id) === index).slice(0, max);
}
