import assert from "node:assert/strict";
import test from "node:test";
import { AcademicCalendarService } from "../src/Application/services/academicCalendar/AcademicCalendarService";
import {
  canManageScope,
  canReadScope,
  validDateRange,
} from "../src/Application/services/academicCalendar/academicCalendarRules";
import {
  parseAcademicCalendarCsv,
  serializeAcademicCalendarCsv,
} from "../src/Application/services/academicCalendar/academicCalendarCsv";
import type { IAcademicCalendarRepository } from "../src/Domain/repositories/academicCalendar/IAcademicCalendarRepository";
import { Ok } from "../src/shared/result";

const manager = {
  sub: 7,
  role: "faculty_manager" as const,
  universityId: 2,
  facultyId: 3,
};
const period = {
  id: 1,
  scope: { type: "faculty" as const, id: 3 },
  academicYear: "2026/2027",
  kind: "semester" as const,
  categoryKey: "semester",
  name: "Winter",
  startsAt: new Date("2026-10-01T00:00:00Z"),
  endsAt: new Date("2027-02-01T00:00:00Z"),
  createdAt: new Date(),
  updatedAt: new Date(),
};

test("academic calendar validates real date ranges and manager scope", () => {
  assert.equal(
    validDateRange(new Date("2026-01-01"), new Date("2026-01-02")),
    true,
  );
  assert.equal(
    validDateRange(new Date("2026-01-02"), new Date("2026-01-01")),
    false,
  );
  assert.equal(canManageScope(manager, { type: "faculty", id: 3 }), true);
  assert.equal(canManageScope(manager, { type: "university", id: 2 }), false);
});

test("academic calendar exposes work-calendar categories to read-only roles", async () => {
  const { academicPeriodKindSchema } =
    await import("../src/presentation/schemas/academicCalendar/academicCalendarSchemas");
  for (const kind of [
    "teaching",
    "non_working",
    "make_up",
    "exam",
    "important",
  ] as const) {
    assert.equal(academicPeriodKindSchema.safeParse(kind).success, true);
  }
  assert.equal(
    canReadScope(
      { role: "assistant", universityId: 2, facultyId: 3 },
      { type: "faculty", id: 3 },
    ),
    true,
  );
  assert.equal(
    canReadScope(
      { role: "student", universityId: 2, facultyId: 3 },
      { type: "faculty", id: 3 },
    ),
    true,
  );
  assert.equal(
    canManageScope(
      { role: "assistant", facultyId: 3 },
      { type: "faculty", id: 3 },
    ),
    false,
  );
  assert.equal(
    canManageScope(
      { role: "student", facultyId: 3 },
      { type: "faculty", id: 3 },
    ),
    false,
  );
});

test("academic calendar rejects overlapping periods before persistence", async () => {
  let created = false;
  const repo = {
    findOverlappingPeriod: async () => Ok(period),
    createPeriod: async () => {
      created = true;
      return Ok(period);
    },
  } as unknown as IAcademicCalendarRepository;
  const result = await new AcademicCalendarService(repo).createPeriod(manager, {
    scope: period.scope,
    academicYear: period.academicYear,
    kind: period.kind,
    name: period.name,
    startsAt: period.startsAt,
    endsAt: period.endsAt,
  });
  assert.equal(result.ok, false);
  assert.equal(created, false);
});

test("academic calendar keeps list results scoped to the requested academic year", async () => {
  let receivedYear: string | undefined;
  const repo = {
    list: async (
      _tenant: unknown,
      scope: typeof period.scope,
      range: { academicYear?: string },
    ) => {
      receivedYear = range.academicYear;
      return Ok({ scope, periods: [], blackouts: [], categories: [] });
    },
  } as unknown as IAcademicCalendarRepository;
  const result = await new AcademicCalendarService(repo).list(
    manager,
    period.scope,
    {
      academicYear: "2026/2027",
    },
  );
  assert.equal(result.ok, true);
  assert.equal(receivedYear, "2026/2027");
});

test("release calendar contract exposes only typed content references", async () => {
  const { releaseScheduleSchema } =
    await import("../src/presentation/schemas/releaseCalendar/releaseCalendarSchemas");
  assert.equal(
    releaseScheduleSchema.safeParse({
      contentType: "material",
      contentId: 1,
      subjectId: 2,
      title: "Week 1",
      releaseAt: "2026-09-01T09:00:00Z",
    }).success,
    true,
  );
  assert.equal(
    releaseScheduleSchema.safeParse({
      contentType: "unknown",
      contentId: 1,
      subjectId: 2,
      title: "Week 1",
      releaseAt: "2026-09-01T09:00:00Z",
    }).success,
    false,
  );
});

test("academic calendar CSV carries category labels and colors and rejects malformed rows", () => {
  const csv = serializeAcademicCalendarCsv({
    academicYear: "2026/2027",
    categories: [
      {
        key: "student_days",
        label: "Studentski dani",
        color: "#12ABEF",
        sortOrder: 80,
      },
    ],
    periods: [
      {
        recordType: "period",
        academicYear: "2026/2027",
        kind: "custom",
        categoryKey: "student_days",
        categoryLabel: "Studentski dani",
        categoryColor: "#12ABEF",
        name: "Dan fakulteta",
        startsAt: new Date("2026-10-01T00:00:00Z"),
        endsAt: new Date("2026-10-02T00:00:00Z"),
        reason: null,
      },
    ],
  });
  const parsed = parseAcademicCalendarCsv(csv, "2026/2027");
  assert.equal(parsed.categories[0]?.label, "Studentski dani");
  assert.equal(parsed.categories[0]?.color, "#12ABEF");
  assert.equal(parsed.periods[0]?.categoryKey, "student_days");
  assert.equal(
    parseAcademicCalendarCsv(
      serializeAcademicCalendarCsv({
        academicYear: "2026/2027",
        categories: [
          {
            key: "student_days",
            label: "Studentski dani",
            color: "#12ABEF",
            sortOrder: 80,
          },
        ],
        periods: [],
      }),
      "2026/2027",
    ).periods.length,
    1,
  );
  assert.throws(() =>
    parseAcademicCalendarCsv(
      csv.replace("2026/2027", "2025/2026"),
      "2026/2027",
    ),
  );
});

test("faculty managers cannot export or manage another faculty calendar", async () => {
  const repo = {} as IAcademicCalendarRepository;
  const service = new AcademicCalendarService(repo);
  assert.equal(
    (await service.exportSnapshot(manager, 99, "2026/2027")).ok,
    false,
  );
  assert.equal(
    (
      await service.upsertCategory(manager, {
        facultyId: 99,
        key: "custom_days",
        label: "Dani",
        color: "#123456",
        sortOrder: 80,
      })
    ).ok,
    false,
  );
});
