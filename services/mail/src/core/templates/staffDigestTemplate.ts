import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
} from "../emailLayout";
import { messagesFor, pluralize, type EmailLocale } from "../i18n";
import type { DigestCadence, StaffDigestSubjectRow } from "../../models/SendDigestBatchBody";
import { BRAND } from "../brand";

/**
 * Staff digest (#71) — the cadence-aware successor to `weeklyDigestTemplate`.
 *
 * The daily and weekly variants are framed differently on purpose. Weekly is a roll-up: every
 * subject you teach, with its attendance rate. Daily is exception-only — it exists to surface what
 * changed yesterday, so it leads with students who crossed the risk threshold rather than repeating
 * a rate that barely moves day to day.
 */

function digestPreferencesNote(preferencesUrl: string | null | undefined, note: string): string {
  if (!preferencesUrl) return "";
  // A digest is a periodic summary the user opted into, not a transactional message, so it carries
  // a visible way out on every send. Cheaper for us than being marked as spam, and it is what
  // CAN-SPAM/GDPR-era recipients expect of any recurring mail.
  return /* html */ `
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid ${LIGHT.border};font-size:11px;color:${LIGHT.textMuted};">
      ${note}
    </div>`;
}

export function staffDigestTemplate(
  cadence: DigestCadence,
  subjects: StaffDigestSubjectRow[],
  appName = BRAND.product,
  preferencesUrl?: string | null,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const copy = t.staffDigest[cadence];

  const subjectRow = (s: StaffDigestSubjectRow) => {
    const rateColor = s.avgAttendancePct >= 70 ? LIGHT.success : s.avgAttendancePct >= 50 ? LIGHT.warning : LIGHT.danger;
    // Real plural rules, replacing the old `termin(a)` / `student(a)` hedge — that form has no
    // equivalent in English, Hungarian or French, and reads as unfinished even in Serbian.
    const sessions = pluralize(s.totalSessions, copy.sessions, locale);
    const atRisk = pluralize(s.studentsAtRiskCount, t.staffDigest.atRisk, locale);
    return /* html */ `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid ${LIGHT.border};">
          <div style="font-size:14px;font-weight:700;color:${LIGHT.textPrimary};">${s.subjectName}</div>
          <div style="font-size:11px;color:${LIGHT.textMuted};margin-top:2px;">
            ${sessions}
            ${s.studentsAtRiskCount > 0 ? ` &nbsp;·&nbsp; <span style="color:${LIGHT.danger};">${atRisk}</span>` : ""}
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
      ${digestPreferencesNote(preferencesUrl, t.staffDigest.preferencesNote(preferencesUrl ?? "", `color:${LIGHT.primary};`))}
    ` +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function staffDigestText(
  cadence: DigestCadence,
  subjects: StaffDigestSubjectRow[],
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.staffDigest[cadence].heading,
    "",
    ...subjects.map((s) => {
      const sessions = pluralize(s.totalSessions, t.staffDigest.sessionsPlain, locale);
      const atRisk = pluralize(s.studentsAtRiskCount, t.staffDigest.atRiskPlain, locale);
      return `${s.subjectName}: ${s.avgAttendancePct}% (${sessions}, ${atRisk})`;
    }),
  ].join("\n");
}
