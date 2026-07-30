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
import type {
  DigestCadence,
  StudentDigestDeadlineRow,
  StudentDigestGradeRow,
} from "../../models/SendDigestBatchBody";

/**
 * Student digest (#71).
 *
 * Deliberately NOT the staff shape. An assistant's digest answers "how is my cohort doing" —
 * attendance rates, students at risk. None of that is actionable for a student, and the roster
 * numbers are not even theirs to see. A student's digest answers "what do I owe and how did I do":
 * upcoming deadlines first, then scores published since the last one.
 */

const COPY: Record<DigestCadence, { badge: string; heading: string }> = {
  daily: { badge: "Današnji pregled", heading: "Dnevni pregled" },
  weekly: { badge: "Pregled nedelje", heading: "Nedeljni pregled" },
};

function formatDeadline(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  // Fixed sr-Latn formatting: the recipient's locale is not known here, and a digest is read at a
  // glance, so a stable dd.mm. HH:MM beats a locale guess.
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}. u ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

function deadlineSection(deadlines: StudentDigestDeadlineRow[]): string {
  if (deadlines.length === 0) return "";
  const row = (d: StudentDigestDeadlineRow) => /* html */ `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};">
        <div style="font-size:14px;font-weight:700;color:${LIGHT.textPrimary};">${d.title}</div>
        <div style="font-size:11px;color:${LIGHT.textMuted};margin-top:2px;">${d.subjectName}</div>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};text-align:right;white-space:nowrap;">
        <span style="font-size:12px;font-weight:600;color:${LIGHT.warning};">${formatDeadline(d.closesAt)}</span>
      </td>
    </tr>`;
  return /* html */ `
    <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:${LIGHT.textMuted};margin:4px 0 8px;">
      Rokovi koji se bliže
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
      ${deadlines.map(row).join("")}
    </table>`;
}

function gradeSection(grades: StudentDigestGradeRow[]): string {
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
      Novi rezultati
    </div>
    <table style="width:100%;border-collapse:collapse;">
      ${grades.map(row).join("")}
    </table>`;
}

function digestPreferencesNote(preferencesUrl?: string | null): string {
  if (!preferencesUrl) return "";
  return /* html */ `
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid ${LIGHT.border};font-size:11px;color:${LIGHT.textMuted};">
      Ritam ovih poruka možete promeniti ili ih isključiti u
      <a href="${preferencesUrl}" style="color:${LIGHT.primary};">podešavanjima naloga</a>.
    </div>`;
}

export function studentDigestTemplate(
  cadence: DigestCadence,
  firstName: string,
  deadlines: StudentDigestDeadlineRow[],
  grades: StudentDigestGradeRow[],
  appName = "Tapiz",
  preferencesUrl?: string | null,
): string {
  const copy = COPY[cadence];
  return (
    emailDocumentOpen(`${copy.heading} · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · ${copy.heading}`, copy.badge) +
    emailContentOpen() +
    emailGreeting(`Zdravo ${firstName},`) +
    /* html */ `
      <div style="font-size:13px;color:${LIGHT.textMuted};margin-bottom:20px;">
        Kratak pregled Vaših obaveza i rezultata.
      </div>
      ${deadlineSection(deadlines)}
      ${gradeSection(grades)}
      ${digestPreferencesNote(preferencesUrl)}
    ` +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function studentDigestText(
  cadence: DigestCadence,
  firstName: string,
  deadlines: StudentDigestDeadlineRow[],
  grades: StudentDigestGradeRow[],
): string {
  const lines: string[] = [COPY[cadence].heading, "", `Zdravo ${firstName},`, ""];
  if (deadlines.length > 0) {
    lines.push("Rokovi koji se bliže:");
    lines.push(...deadlines.map((d) => `- ${d.title} (${d.subjectName}) — ${formatDeadline(d.closesAt)}`));
    lines.push("");
  }
  if (grades.length > 0) {
    lines.push("Novi rezultati:");
    lines.push(
      ...grades.map(
        (g) => `- ${g.columnName} (${g.subjectName}): ${g.points}${g.maxPoints !== null ? `/${g.maxPoints}` : ""}`,
      ),
    );
  }
  return lines.join("\n");
}
