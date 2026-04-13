/** Parse a Hono route param (always string) to int */
export function intParam(p: string): number {
  return parseInt(p, 10);
}

/** Parse an optional query string value to int */
export function intQuery(p: string | undefined): number {
  if (p === undefined) return NaN;
  return parseInt(p, 10);
}
