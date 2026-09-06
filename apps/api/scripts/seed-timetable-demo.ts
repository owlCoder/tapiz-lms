import "dotenv/config";
import { db, pool } from "../src/Infrastructure/db";
import { rooms } from "../src/Infrastructure/db/schema/resourceBooking.schema";
import { subjects } from "../src/Infrastructure/db/schema/subject.schema";
import { assistants } from "../src/Infrastructure/db/schema/auth.schema";
import { studentGroups, teacherAvailability } from "../src/Infrastructure/db/schema/timetable.schema";
import { studyPrograms } from "../src/Infrastructure/db/schema/institution.schema";
import { eq } from "drizzle-orm";
import { createLogger } from "../src/Infrastructure/logging/logger";
import { checkSeedTarget } from "../src/shared/seedTarget";

const logger = createLogger();

async function main() {
  const target = checkSeedTarget({
    databaseUrl: process.env.DATABASE_URL,
    dbHost: process.env.DB_HOST,
    nodeEnv: process.env.NODE_ENV,
  });
  if (!target.allowed) throw new Error(target.reason);

  const [program] = await db.select().from(studyPrograms).where(eq(studyPrograms.id, 1));
  if (!program) throw new Error("study_program id=1 not found — seed expects existing FTN PSI program");
  const facultyId = program.facultyId;

  const existingAssistants = await db.select().from(assistants).where(eq(assistants.facultyId, facultyId));
  if (existingAssistants.length === 0) throw new Error("no assistants found for facultyId=" + facultyId);

  const roomDefs = [
    { name: "Amfiteatar A1", roomType: "lecture_hall", capacity: 200 },
    { name: "Amfiteatar A2", roomType: "lecture_hall", capacity: 150 },
    { name: "Računarska učionica RC-1", roomType: "lab", capacity: 32 },
    { name: "Računarska učionica RC-2", roomType: "lab", capacity: 16 },
    { name: "Učionica 219", roomType: "classroom", capacity: 40 },
  ];
  const insertedRooms = await db.insert(rooms).values(
    roomDefs.map((r) => ({ facultyId, name: r.name, roomType: r.roomType, capacity: r.capacity, isActive: true })),
  ).returning();
  logger.info(`Inserted ${insertedRooms.length} rooms`);

  const owner = existingAssistants[0];
  const subjectDefs = [
    { name: "Arhitektura računara", code: "AR-DEMO", weeklyHours: { lecture: 2, exercise_auditory: 0, exercise_computer: 2 } },
    { name: "Uvod u algoritme", code: "UUA-DEMO", weeklyHours: { lecture: 2, exercise_auditory: 2, exercise_computer: 0 } },
    { name: "Matematička analiza", code: "MA-DEMO", weeklyHours: { lecture: 3, exercise_auditory: 3, exercise_computer: 0 } },
  ];
  const insertedSubjects = await db.insert(subjects).values(
    subjectDefs.map((s) => ({
      name: s.name,
      code: s.code,
      assistant_id: owner.id,
      weeklyHours: s.weeklyHours,
      isActive: true,
    })),
  ).returning();
  logger.info(`Inserted ${insertedSubjects.length} subjects with weeklyHours`);

  const insertedGroups = await db.insert(studentGroups).values([
    { facultyId, studyProgramId: program.id, name: "PSI 2026/27 - I godina", studentCount: 90 },
  ]).returning();
  logger.info(`Inserted ${insertedGroups.length} student group(s)`);

  if (existingAssistants.length > 1) {
    await db.insert(teacherAvailability).values([
      { assistantId: existingAssistants[1].id, dayOfWeek: 6, startTime: "00:00", endTime: "23:59", kind: "unavailable" },
    ]);
    logger.info("Inserted 1 teacher_availability row (Saturday unavailable demo)");
  }

  logger.info("Seed complete. facultyId=" + facultyId + " studyProgramId=" + program.id);
  logger.info("Subject ids: " + insertedSubjects.map((s) => s.id).join(", "));
  logger.info("Room ids: " + insertedRooms.map((r) => r.id).join(", "));
  logger.info("Student group id: " + insertedGroups[0]?.id);
  await pool.end();
}

main().catch((err) => {
  logger.error("Seed timetable demo failed", err);
  process.exit(1);
});
