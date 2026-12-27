import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

test("a random split never repeats a team name, even after a team was deleted", async () => {
  const { TeamService } = await import("../src/Application/services/team/TeamService");
  const names: string[] = [];
  const Ctor = TeamService as unknown as new (...deps: unknown[]) => InstanceType<typeof TeamService>;
  const teams = new Ctor(
    {
      listUnassignedStudentIds: async () => ({ ok: true, value: [1, 2, 3, 4] }),
      // "Tim 1" was deleted, so two teams remain and the highest number is 3.
      listBySubject: async () => ({ ok: true, value: [{ name: "Tim 2" }, { name: "Tim 3" }] }),
      createTeamsBulk: async (_subject: number, created: Array<{ name: string }>) => {
        names.push(...created.map((team) => team.name));
        return { ok: true, value: undefined };
      },
    },
    { hasAccess: async () => ({ ok: true, value: true }) },
    {},
  );
  await teams.randomize(1, 1, { teamSize: 2 });
  assert.deepEqual(names, ["Tim 4", "Tim 5"]);
});
