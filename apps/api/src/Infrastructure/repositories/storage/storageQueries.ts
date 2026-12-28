/** A `LIKE` pattern for values starting with `prefix`, with the wildcards in it taken literally. */
export function likePrefix(prefix: string): string {
  return `${prefix.replace(/[\\%_]/g, "\\$&")}%`;
}

/** Keyset cursor for lists ordered by `(created_at DESC, id DESC)`. */
export function pageCursor(at: Date, id: string | number): string {
  return `${at.toISOString()}|${id}`;
}

export function readPageCursor(cursor: string | undefined): { at: Date; id: string } | null {
  const [time, id] = cursor?.split("|") ?? [];
  const at = new Date(time ?? "");
  return id && !Number.isNaN(at.getTime()) ? { at, id } : null;
}
