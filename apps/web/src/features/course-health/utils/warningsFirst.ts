/** The same rows, the ones that need attention on top. */
export function warningsFirst<T>(items: readonly T[], isWarning: (item: T) => boolean): T[] {
  return [...items].sort((a, b) => Number(isWarning(b)) - Number(isWarning(a)));
}
