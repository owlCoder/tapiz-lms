// The print palette is shared with the PDF exports; this adds what ExcelJS needs.
import type { RGB } from "@stative/service-kit/palette";

export { C, type RGB } from "@stative/service-kit/palette";

/** ARGB hex string used directly in ExcelJS (e.g. "FF1e4271"). */
export type ARGB = string;

/** Convert RGB tuple → ExcelJS ARGB hex string (fully opaque). */
export function argb([r, g, b]: RGB): ARGB {
  return `FF${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
}
