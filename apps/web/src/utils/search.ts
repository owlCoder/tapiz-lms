/** Normalise a string for case- and diacritic-insensitive matching. */
export function normalise(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function matchesQuery(query: string, ...fields: string[]) {
  const q = normalise(query);
  return fields.some((f) => normalise(f).includes(q));
}