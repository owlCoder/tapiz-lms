/** Drizzle wraps driver errors in `cause`; inspect only bounded structured codes. */
function hasDriverCode(error: unknown, names: readonly string[], numbers: readonly number[]): boolean {
  let current: unknown = error;
  const visited = new Set<unknown>();
  for (let depth = 0; depth < 5 && current && typeof current === "object" && !visited.has(current); depth++) {
    visited.add(current);
    const entry = current as { code?: unknown; errno?: unknown; cause?: unknown };
    if ((typeof entry.code === "string" && names.includes(entry.code))
      || (typeof entry.errno === "number" && numbers.includes(entry.errno))) return true;
    current = entry.cause;
  }
  return false;
}

export const isDuplicateKeyError = (error: unknown): boolean => hasDriverCode(error, ["ER_DUP_ENTRY"], [1062]);
export const isForeignKeyError = (error: unknown): boolean => hasDriverCode(error, ["ER_NO_REFERENCED_ROW_2", "ER_ROW_IS_REFERENCED_2"], [1451, 1452]);
export const isTransactionRetryableError = (error: unknown): boolean => hasDriverCode(error, ["ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"], [1213, 1205]);
