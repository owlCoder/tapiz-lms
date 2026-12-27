/** A copy of the amounts with one of them set; zero removes it. */
export function withAmount(amounts: Record<string, number>, key: string, amount: number): Record<string, number> {
  const next = { ...amounts };
  if (amount > 0) next[key] = amount;
  else delete next[key];
  return next;
}
