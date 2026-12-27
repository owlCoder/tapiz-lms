interface Named { id: number; shortName: string }

interface Linked {
  facultyId: number | null;
  universityId?: number | null;
  facultyShortName?: string | null;
  universityShortName?: string | null;
}

/** "Faculty · University" from what the row carries, falling back to the loaded lists. */
export function institutionLabel(row: Linked, faculties: Named[], universities: Named[]): string {
  const faculty = row.facultyShortName ?? (row.facultyId ? (faculties.find((f) => f.id === row.facultyId)?.shortName ?? `F${row.facultyId}`) : null);
  const university = row.universityShortName ?? universities.find((u) => u.id === row.universityId)?.shortName ?? null;
  return [faculty, university].filter(Boolean).join(" · ");
}
