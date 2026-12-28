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
import type { WeeklyDigestSubjectRow } from "../../models/SendWeeklyDigestBody";
import { BRAND } from "../brand";

export function weeklyDigestTemplate(
  subjects: WeeklyDigestSubjectRow[],
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);

  const subjectRow = (s: WeeklyDigestSubjectRow) => {
    const rateColor = s.avgAttendancePct >= 70 ? LIGHT.success : s.avgAttendancePct >= 50 ? LIGHT.warning : LIGHT.danger;
    const sessions = pluralize(s.totalSessions, t.weeklyDigest.sessions, locale);
    const atRisk = pluralize(s.studentsAtRiskCount, t.weeklyDigest.atRisk, locale);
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
    emailDocumentOpen(t.weeklyDigest.documentTitle(appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.weeklyDigest.headerTitle}`,
      t.weeklyDigest.badge,
    ) +
    emailContentOpen() +
    /* html */ `
      <div style="font-size:13px;color:${LIGHT.textMuted};margin-bottom:16px;">
        ${t.weeklyDigest.intro}
      </div>
      <table style="width:100%;border-collapse:collapse;">
        ${subjects.map(subjectRow).join("")}
      </table>
    ` +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function weeklyDigestText(
  subjects: WeeklyDigestSubjectRow[],
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.weeklyDigest.heading,
    "",
    ...subjects.map((s) => {
      const sessions = pluralize(s.totalSessions, t.weeklyDigest.sessionsPlain, locale);
      const atRisk = pluralize(s.studentsAtRiskCount, t.weeklyDigest.atRiskPlain, locale);
      return `${s.subjectName}: ${s.avgAttendancePct}% (${sessions}, ${atRisk})`;
    }),
  ].join("\n");
}
