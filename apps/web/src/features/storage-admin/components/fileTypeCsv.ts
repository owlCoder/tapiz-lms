export const toCsv = (values: string[] | undefined) => (values ?? []).join(", ");

export const fromCsv = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
