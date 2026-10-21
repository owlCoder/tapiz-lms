import assert from "node:assert/strict";
import { test } from "node:test";
import { AgendaRepository } from "../src/Infrastructure/repositories/agenda/AgendaRepository";

for (const occurredAt of ["2026-10-21 09:15:00.000000", new Date("2026-10-21T09:15:00Z")]) {
  test(`agenda normalizes a MySQL COALESCE timestamp (${typeof occurredAt}) before creating the lecture target`, async () => {
    let selection = 0;
    const db = {
      select() {
        const index = selection++;
        const query = {
          from() { return query; },
          innerJoin() { return query; },
          leftJoin() { return query; },
          async where() {
            return index === 5 ? [{ session: { id: 12, subject_id: 7, sessionType: "Predavanja" }, subjectName: "Test subject", occurredAt }] : [];
          },
        };
        return query;
      },
    };
    const rows = await new AgendaRepository(db as never).findStudentItems(4, new Date("2026-10-21T00:00:00Z"), new Date("2026-10-28T00:00:00Z"));
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.id, "lecture:12:2026-10-21T09:15:00.000Z");
    assert.equal(rows[0]?.startsAt.toISOString(), "2026-10-21T09:15:00.000Z");
    assert.deepEqual(rows[0]?.target, { type: "lecture", entityId: 12, subjectId: 7 });
  });
}
