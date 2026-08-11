import "dotenv/config";
import { pool } from "../src/Infrastructure/db";

const SUBJECT_ID = Number(process.argv.find((arg) => arg.startsWith("--subject-id="))?.split("=")[1]);
const CONFIRMED = process.argv.includes("--confirm-dev-data");
const MARKER = "[DEMO UVID]";

if (!Number.isInteger(SUBJECT_ID) || SUBJECT_ID <= 0 || !CONFIRMED) {
  console.error("Usage: npm run seed:course-insights -- --subject-id=<id> --confirm-dev-data");
  process.exit(1);
}
if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production") {
  console.error("Refusing to seed demo data in a production environment.");
  process.exit(1);
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const subjectResult = await client.query<{ id: number; name: string; assistant_id: number }>(
      `SELECT id, name, assistant_id FROM subjects WHERE id = $1 FOR UPDATE`,
      [SUBJECT_ID],
    );
    const subject = subjectResult.rows[0];
    if (!subject) throw new Error(`Subject ${SUBJECT_ID} does not exist.`);

    const studentsResult = await client.query<{ id: number }>(
      `SELECT student_id AS id FROM student_subjects WHERE subject_id = $1 ORDER BY student_id LIMIT 180`,
      [SUBJECT_ID],
    );
    const studentIds = studentsResult.rows.map((row) => row.id);
    if (studentIds.length < 60) throw new Error(`At least 60 enrolled students are required; found ${studentIds.length}.`);

    await client.query(`DELETE FROM practical_activities WHERE subject_id = $1 AND title LIKE $2`, [SUBJECT_ID, `${MARKER}%`]);
    await client.query(`DELETE FROM quizzes WHERE subject_id = $1 AND title LIKE $2`, [SUBJECT_ID, `${MARKER}%`]);
    await client.query(`DELETE FROM question_banks WHERE subject_id = $1 AND name = $2`, [SUBJECT_ID, `${MARKER} banka pitanja`]);

    const activitySpecs = [
      { title: `${MARKER} API orkestracija`, opens: "-21 days", closes: "-14 days", submitted: 156 },
      { title: `${MARKER} Distribuirani keš`, opens: "-14 days", closes: "-7 days", submitted: 108 },
      { title: `${MARKER} Replikacija podataka`, opens: "-9 days", closes: "-2 days", submitted: 72 },
      { title: `${MARKER} Projektni checkpoint`, opens: "+1 day", closes: "+3 days", submitted: 0 },
    ];
    for (const spec of activitySpecs) {
      const inserted = await client.query<{ id: number }>(
        `INSERT INTO practical_activities
          (subject_id, assistant_id, title, "activityType", description, "visibleFrom", "uploadsOpenAt", "uploadsCloseAt")
         VALUES ($1, $2, $3, 'projekat', 'Realističan demonstracioni uzorak za pregled analitike.', NOW() + $4::interval, NOW() + $4::interval, NOW() + $5::interval)
         RETURNING id`,
        [SUBJECT_ID, subject.assistant_id, spec.title, spec.opens, spec.closes],
      );
      const activityId = inserted.rows[0].id;
      if (spec.submitted > 0) {
        const submitters = studentIds.slice(0, Math.min(spec.submitted, studentIds.length));
        await client.query(
          `INSERT INTO activity_submissions (activity_id, student_id, score, comment, "submittedAt", "updatedAt")
           SELECT $1, student_id, 65 + (ordinality % 36), $2, NOW() - interval '3 days', NOW() - interval '3 days'
           FROM unnest($3::int[]) WITH ORDINALITY AS selected(student_id, ordinality)`,
          [activityId, `${MARKER} automatski generisan uzorak`, submitters],
        );
      }
    }

    const bank = await client.query<{ id: number }>(
      `INSERT INTO question_banks (name, subject_id, assistant_id) VALUES ($1, $2, $3) RETURNING id`,
      [`${MARKER} banka pitanja`, SUBJECT_ID, subject.assistant_id],
    );
    const questionSpecs = [
      { text: `${MARKER} Koji obrazac najbolje smanjuje spregu servisa?`, correct: "Event-driven komunikacija", wrong: ["Deljena baza", "Globalni mutex", "Direktan pristup memoriji"] },
      { text: `${MARKER} Kada je CAP kompromis najizraženiji?`, correct: "Tokom mrežne particije", wrong: ["Pri kompajliranju", "Kod lokalnog keša", "Tokom statičke analize"] },
      { text: `${MARKER} Čemu služi idempotency ključ?`, correct: "Sprečava duplu obradu zahteva", wrong: ["Ubrzava DNS", "Šifruje payload", "Menja HTTP metod"] },
      { text: `${MARKER} Koja metrika opisuje rep kašnjenja?`, correct: "p99 latencija", wrong: ["Prosečna veličina tima", "Broj grana", "Cyclomatic complexity"] },
    ];
    const questionRows: Array<{ id: number; correctOptionId: number; wrongOptionIds: number[] }> = [];
    for (const [position, spec] of questionSpecs.entries()) {
      const question = await client.query<{ id: number }>(
        `INSERT INTO questions (bank_id, text, type, points, explanation, position) VALUES ($1, $2, 'single', 1, $3, $4) RETURNING id`,
        [bank.rows[0].id, spec.text, "Demonstraciono pitanje za statistički uzorak.", position],
      );
      const optionRows = await client.query<{ id: number; is_correct: boolean }>(
        `INSERT INTO question_options (question_id, text, is_correct, position)
         SELECT $1, option_text, is_correct, position
         FROM unnest($2::text[], $3::boolean[], $4::int[]) AS options(option_text, is_correct, position)
         RETURNING id, is_correct`,
        [question.rows[0].id, [spec.correct, ...spec.wrong], [true, false, false, false], [0, 1, 2, 3]],
      );
      questionRows.push({
        id: question.rows[0].id,
        correctOptionId: optionRows.rows.find((option) => option.is_correct)!.id,
        wrongOptionIds: optionRows.rows.filter((option) => !option.is_correct).map((option) => option.id),
      });
    }

    const quiz = await client.query<{ id: number }>(
      `INSERT INTO quizzes (title, subject_id, assistant_id, "opensAt", "closesAt", "durationMinutes", "maxAttempts", "showResultsAfter", "showDetailedResults")
       VALUES ($1, $2, $3, NOW() - interval '10 days', NOW() - interval '3 days', 35, 1, 'submission', true) RETURNING id`,
      [`${MARKER} Konzistentnost i otpornost`, SUBJECT_ID, subject.assistant_id],
    );
    for (const [position, question] of questionRows.entries()) {
      await client.query(`INSERT INTO quiz_questions (quiz_id, question_id, position) VALUES ($1, $2, $3)`, [quiz.rows[0].id, question.id, position]);
    }

    const submittedStudents = studentIds.slice(0, 36);
    for (const [studentIndex, studentId] of submittedStudents.entries()) {
      const choices = questionRows.map((question, questionIndex) => {
        const correctLimits = [34, 5, 8, 10];
        return studentIndex < correctLimits[questionIndex]
          ? question.correctOptionId
          : question.wrongOptionIds[(studentIndex + questionIndex) % question.wrongOptionIds.length];
      });
      const correctCount = choices.filter((choice, index) => choice === questionRows[index].correctOptionId).length;
      const attempt = await client.query<{ id: number }>(
        `INSERT INTO quiz_attempts (quiz_id, student_id, "questionOrder", "optionOrders", "startedAt", "submittedAt", score, "maxScore")
         VALUES ($1, $2, $3, '{}'::jsonb, NOW() - interval '4 days', NOW() - interval '4 days' + interval '22 minutes', $4, 4) RETURNING id`,
        [quiz.rows[0].id, studentId, JSON.stringify(questionRows.map((question) => question.id)), correctCount],
      );
      for (const [questionIndex, question] of questionRows.entries()) {
        await client.query(
          `INSERT INTO attempt_answers (attempt_id, question_id, "selectedOptions") VALUES ($1, $2, $3)`,
          [attempt.rows[0].id, question.id, JSON.stringify([choices[questionIndex]])],
        );
      }
    }
    for (const studentId of studentIds.slice(36, 48)) {
      await client.query(
        `INSERT INTO quiz_attempts (quiz_id, student_id, "questionOrder", "optionOrders", "startedAt") VALUES ($1, $2, $3, '{}'::jsonb, NOW() - interval '4 days')`,
        [quiz.rows[0].id, studentId, JSON.stringify(questionRows.map((question) => question.id))],
      );
    }

    await client.query(
      `INSERT INTO quizzes (title, subject_id, assistant_id, "opensAt", "closesAt", "durationMinutes", "maxAttempts")
       VALUES ($1, $2, $3, NOW() + interval '1 day', NOW() + interval '3 days 4 hours', 25, 1)`,
      [`${MARKER} Mini provera: skaliranje`, SUBJECT_ID, subject.assistant_id],
    );

    await client.query("COMMIT");
    console.log(JSON.stringify({ subjectId: subject.id, subject: subject.name, enrolledSample: studentIds.length, activities: activitySpecs.length, submittedQuizAttempts: 36, abandonedQuizAttempts: 12, questions: questionRows.length }, null, 2));
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
