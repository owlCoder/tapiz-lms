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
  type EmailListRow,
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

  const rows = subjects.map((s): EmailListRow => ({
    title: s.subjectName,
    subtitle: pluralize(s.totalSessions, t.weeklyDigest.sessions, locale),
    flag: s.studentsAtRiskCount > 0 ? pluralize(s.studentsAtRiskCount, t.weeklyDigest.atRisk, locale) : undefined,
    value: `${s.avgAttendancePct}%`,
    valueColor: s.avgAttendancePct >= 70 ? LIGHT.success : s.avgAttendancePct >= 50 ? LIGHT.warning : LIGHT.danger,
  }));

  return (
    emailDocumentOpen(t.weeklyDigest.documentTitle(appName)) +
    emailHeader(t.weeklyDigest.headerTitle, t.weeklyDigest.badge) +
    emailContentOpen() +
    emailInstruction(t.weeklyDigest.intro) +
    emailList("", rows) +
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
