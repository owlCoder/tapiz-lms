/** Drizzle raw execute() returns DATETIME as unzoned UTC strings, unlike ORM reads.
 * Never let the host timezone reinterpret the LMS's UTC DATETIME convention.
 */
export function mysqlDate(value: Date | string): Date {
  const normalized = typeof value === "string" && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?$/.test(value)
    ? `${value.replace(" ", "T")}Z`
    : value;
  const date = new Date(normalized);
  if (!Number.isFinite(date.getTime())) throw new Error("Invalid MySQL date value");
  return date;
}

export function mysqlDateOrNull(value: Date | string | null): Date | null {
  return value === null ? null : mysqlDate(value);
}
