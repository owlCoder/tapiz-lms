import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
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
  const row = (d: StudentDigestDeadlineRow) => /* html */ `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};">
        <div style="font-size:14px;font-weight:700;color:${LIGHT.textPrimary};">${d.title}</div>
        <div style="font-size:11px;color:${LIGHT.textMuted};margin-top:2px;">${d.subjectName}</div>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};text-align:right;white-space:nowrap;">
        <span style="font-size:12px;font-weight:600;color:${LIGHT.warning};">${formatDeadline(d.closesAt, locale, t)}</span>
      </td>
    </tr>`;
  return /* html */ `
    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${LIGHT.textMuted};margin:4px 0 8px;">
      ${t.studentDigest.deadlinesHeading}
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
      ${deadlines.map(row).join("")}
    </table>`;
}

function gradeSection(grades: StudentDigestGradeRow[], t: EmailMessages): string {
  if (grades.length === 0) return "";
  const row = (g: StudentDigestGradeRow) => /* html */ `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};">
        <div style="font-size:14px;font-weight:700;color:${LIGHT.textPrimary};">${g.columnName}</div>
        <div style="font-size:11px;color:${LIGHT.textMuted};margin-top:2px;">${g.subjectName}</div>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};text-align:right;white-space:nowrap;">
        <span style="font-size:16px;font-weight:700;color:${LIGHT.primary};">${g.points}${g.maxPoints !== null ? `<span style="font-size:12px;font-weight:600;color:${LIGHT.textMuted};">/${g.maxPoints}</span>` : ""}</span>
      </td>
    </tr>`;
  return /* html */ `
    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${LIGHT.textMuted};margin:4px 0 8px;">
      ${t.studentDigest.gradesHeading}
    </div>
    <table style="width:100%;border-collapse:collapse;">
      ${grades.map(row).join("")}
    </table>`;
}

function digestPreferencesNote(preferencesUrl: string | null | undefined, note: string): string {
  if (!preferencesUrl) return "";
  return /* html */ `
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid ${LIGHT.border};font-size:11px;color:${LIGHT.textMuted};">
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
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · ${copy.heading}`, copy.badge) +
    emailContentOpen() +
    emailGreeting(t.common.greetingCasual(firstName)) +
    /* html */ `
      <div style="font-size:13px;color:${LIGHT.textMuted};margin-bottom:20px;">
        ${t.studentDigest.intro}
      </div>
      ${deadlineSection(deadlines, locale, t)}
      ${gradeSection(grades, t)}
      ${digestPreferencesNote(preferencesUrl, t.studentDigest.preferencesNote(preferencesUrl ?? "", `color:${LIGHT.primary};`))}
    ` +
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
