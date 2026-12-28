import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
  emailInstruction,
  emailList,
  escapeHtml,
  type EmailListRow,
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
    <div style="margin-bottom:16px;font-size:12px;line-height:19px;color:${LIGHT.textMuted};">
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

  const rows = subjects.map((s): EmailListRow => ({
    title: s.subjectName,
    subtitle: pluralize(s.totalSessions, copy.sessions, locale),
    flag: s.studentsAtRiskCount > 0 ? pluralize(s.studentsAtRiskCount, t.staffDigest.atRisk, locale) : undefined,
    value: `${s.avgAttendancePct}%`,
    valueColor: s.avgAttendancePct >= 70 ? LIGHT.success : s.avgAttendancePct >= 50 ? LIGHT.warning : LIGHT.danger,
  }));

  return (
    emailDocumentOpen(`${copy.heading} · ${appName}`) +
    emailHeader(copy.heading, copy.badge) +
    emailContentOpen() +
    emailInstruction(copy.intro) +
    emailList("", rows) +
    digestPreferencesNote(preferencesUrl, t.staffDigest.preferencesNote(escapeHtml(preferencesUrl ?? ""), `color:${LIGHT.primary};`)) +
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
