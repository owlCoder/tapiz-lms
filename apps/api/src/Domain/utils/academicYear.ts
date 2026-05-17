export function getCurrentAcademicYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  if (month >= 9) return `${year}/${year + 1}`;
  return `${year - 1}/${year}`;
}

export function getAcademicYearOptions(before = 2, after = 2): string[] {
  const current = getCurrentAcademicYear();
  const startYear = parseInt(current.split("/")[0]);
  return Array.from({ length: before + after + 1 }, (_, i) => {
    const y = startYear - before + i;
    return `${y}/${y + 1}`;
  });
}
