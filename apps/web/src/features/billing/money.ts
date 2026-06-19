/** Prikaz minor jedinica (para) u RS formatu — mora se slagati sa backend formatMinor. */
export function formatMinor(minor: number, currency = "RSD"): string {
  const negative = minor < 0;
  const abs = Math.abs(minor);
  const major = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${negative ? "-" : ""}${major.toLocaleString("de-DE")},${String(frac).padStart(2, "0")} ${currency}`;
}
