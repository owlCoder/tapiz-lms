import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
  emailInstruction,
  emailList,
  escapeHtml,
} from "../emailLayout";
import { formatDayMonthTime, messagesFor, type EmailLocale, type EmailMessages } from "../i18n";
import type {
  DigestCadence,
  StudentDigestDeadlineRow,
  StudentDigestGradeRow,
} from "../../models/SendDigestBatchBody";
import { BRAND } from "../brand";

/**
 * Student digest (#71).
 *
 * Deliberately NOT the staff shape. An assistant's digest answers "how is my cohort doing" —
 * attendance rates, students at risk. None of that is actionable for a student, and the roster
 * numbers are not even theirs to see. A student's digest answers "what do I owe and how did I do":
 * upcoming deadlines first, then scores published since the last one.
 */

/**
 * Deadline stamp, e.g. `31.12. u 23:59`.
 *
 * Previously hand-built from UTC parts with a hardcoded Serbian `u`, which printed the wrong hour
 * for every recipient (the app shows Belgrade time) and the wrong word for four of the five locales.
 * Both now come from the shared formatter.
 */
function formatDeadline(iso: string, locale: EmailLocale, t: EmailMessages): string {
  return formatDayMonthTime(iso, locale, t.common.at) ?? "";
}

function deadlineSection(
  deadlines: StudentDigestDeadlineRow[],
  locale: EmailLocale,
  t: EmailMessages,
): string {
  if (deadlines.length === 0) return "";
  return emailList(
    t.studentDigest.deadlinesHeading,
    deadlines.map((d) => ({
      title: d.title,
      subtitle: d.subjectName,
      value: formatDeadline(d.closesAt, locale, t),
      valueColor: LIGHT.warning,
    })),
  );
}

function gradeSection(grades: StudentDigestGradeRow[], t: EmailMessages): string {
  if (grades.length === 0) return "";
  return emailList(
    t.studentDigest.gradesHeading,
    grades.map((g) => ({
      title: g.columnName,
      subtitle: g.subjectName,
      value: g.maxPoints !== null ? `${g.points}/${g.maxPoints}` : String(g.points),
      valueColor: LIGHT.primary,
    })),
  );
}

function digestPreferencesNote(preferencesUrl: string | null | undefined, note: string): string {
  if (!preferencesUrl) return "";
  return /* html */ `
    <div style="margin-bottom:16px;font-size:12px;line-height:19px;color:${LIGHT.textMuted};">
      ${note}
    </div>`;
}

export function studentDigestTemplate(
  cadence: DigestCadence,
  firstName: string,
  deadlines: StudentDigestDeadlineRow[],
  grades: StudentDigestGradeRow[],
  appName = BRAND.product,
  preferencesUrl?: string | null,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const copy = t.studentDigest[cadence];
  return (
    emailDocumentOpen(`${copy.heading} · ${appName}`) +
    emailHeader(copy.heading, copy.badge) +
    emailContentOpen() +
    emailGreeting(t.common.greetingCasual(firstName)) +
    emailInstruction(t.studentDigest.intro) +
    deadlineSection(deadlines, locale, t) +
    gradeSection(grades, t) +
    digestPreferencesNote(preferencesUrl, t.studentDigest.preferencesNote(escapeHtml(preferencesUrl ?? ""), `color:${LIGHT.primary};`)) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function studentDigestText(
  cadence: DigestCadence,
  firstName: string,
  deadlines: StudentDigestDeadlineRow[],
  grades: StudentDigestGradeRow[],
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const lines: string[] = [
    t.studentDigest[cadence].heading,
    "",
    t.common.greetingCasual(firstName),
    "",
  ];
  if (deadlines.length > 0) {
    lines.push(`${t.studentDigest.deadlinesHeading}:`);
    lines.push(
      ...deadlines.map(
        (d) => `- ${d.title} (${d.subjectName}) — ${formatDeadline(d.closesAt, locale, t)}`,
      ),
    );
    lines.push("");
  }
  if (grades.length > 0) {
    lines.push(`${t.studentDigest.gradesHeading}:`);
    lines.push(
      ...grades.map(
        (g) => `- ${g.columnName} (${g.subjectName}): ${g.points}${g.maxPoints !== null ? `/${g.maxPoints}` : ""}`,
      ),
    );
  }
  return lines.join("\n");
}
