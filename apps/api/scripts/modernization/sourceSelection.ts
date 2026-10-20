/** Reviewed source-side WHERE clause. Never follow unrelated rows or inverse descendants. */
export function sourceRowPredicate(table: { name: string; rowSelection: string }): string {
  if (table.rowSelection === "all") return "";
  if (table.name !== "licenses" || table.rowSelection !== "linked_institution_license_chain") {
    throw new Error("Unrecognized approved source row selector.");
  }
  return `id IN (WITH RECURSIVE approved_license_ids(id) AS (
    SELECT id FROM public.licenses WHERE id IN (
      SELECT license_id FROM public.universities WHERE license_id IS NOT NULL
      UNION SELECT license_id FROM public.faculties WHERE license_id IS NOT NULL
    )
    UNION
    SELECT l.supersedes_license_id FROM public.licenses l
      JOIN approved_license_ids a ON a.id=l.id WHERE l.supersedes_license_id IS NOT NULL
  ) SELECT id FROM approved_license_ids)`;
}
