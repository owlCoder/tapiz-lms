import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
} from "../emailLayout";
import type { DigestCadence, StaffDigestSubjectRow } from "../../models/SendDigestBatchBody";

/**
 * Staff digest (#71) — the cadence-aware successor to `weeklyDigestTemplate`.
 *
 * The daily and weekly variants are framed differently on purpose. Weekly is a roll-up: every
 * subject you teach, with its attendance rate. Daily is exception-only — it exists to surface what
 * changed yesterday, so it leads with students who crossed the risk threshold rather than repeating
 * a rate that barely moves day to day.
 */

const COPY: Record<DigestCadence, { badge: string; heading: string; intro: string }> = {
  daily: {
    badge: "Jučerašnji pregled",
    heading: "Dnevni pregled",
    intro: "Šta se promenilo na Vašim predmetima juče.",
  },
  weekly: {
    badge: "Rezime protekle nedelje",
    heading: "Nedeljni izveštaj",
    intro: "Pregled prisustva po predmetima koje vodite u protekloj nedelji.",
  },
};

function digestPreferencesNote(preferencesUrl?: string | null): string {
  if (!preferencesUrl) return "";
  // A digest is a periodic summary the user opted into, not a transactional message, so it carries
  // a visible way out on every send. Cheaper for us than being marked as spam, and it is what
  // CAN-SPAM/GDPR-era recipients expect of any recurring mail.
  return /* html */ `
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid ${LIGHT.border};font-size:11px;color:${LIGHT.textMuted};">
      Ritam ovih poruka možete promeniti ili ih isključiti u
      <a href="${preferencesUrl}" style="color:${LIGHT.primary};">podešavanjima naloga</a>.
    </div>`;
}

export function staffDigestTemplate(
  cadence: DigestCadence,
  subjects: StaffDigestSubjectRow[],
  appName = "Tapiz",
  preferencesUrl?: string | null,
): string {
  const copy = COPY[cadence];

  const subjectRow = (s: StaffDigestSubjectRow) => {
    const rateColor = s.avgAttendancePct >= 70 ? LIGHT.success : s.avgAttendancePct >= 50 ? LIGHT.warning : LIGHT.danger;
    const sessionLabel = cadence === "daily" ? "termin(a) juče" : "termin(a) ove nedelje";
    return /* html */ `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};">
          <div style="font-size:14px;font-weight:700;color:${LIGHT.textPrimary};">${s.subjectName}</div>
          <div style="font-size:11px;color:${LIGHT.textMuted};margin-top:2px;">
            ${s.totalSessions} ${sessionLabel}
            ${s.studentsAtRiskCount > 0 ? ` &nbsp;·&nbsp; <span style="color:${LIGHT.danger};">${s.studentsAtRiskCount} student(a) pod rizikom</span>` : ""}
          </div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};text-align:right;white-space:nowrap;">
          <span style="font-size:16px;font-weight:700;color:${rateColor};">${s.avgAttendancePct}%</span>
        </td>
      </tr>`;
  };

  return (
    emailDocumentOpen(`${copy.heading} · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · ${copy.heading}`, copy.badge) +
    emailContentOpen() +
    /* html */ `
      <div style="font-size:13px;color:${LIGHT.textMuted};margin-bottom:16px;">${copy.intro}</div>
      <table style="width:100%;border-collapse:collapse;">
        ${subjects.map(subjectRow).join("")}
      </table>
      ${digestPreferencesNote(preferencesUrl)}
    ` +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function staffDigestText(cadence: DigestCadence, subjects: StaffDigestSubjectRow[]): string {
  const copy = COPY[cadence];
  return [
    copy.heading,
    "",
    ...subjects.map(
      (s) =>
        `${s.subjectName}: ${s.avgAttendancePct}% (${s.totalSessions} termin(a), ${s.studentsAtRiskCount} pod rizikom)`,
    ),
  ].join("\n");
}
