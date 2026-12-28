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
  emailStats,
  escapeHtml,
} from "../emailLayout";
import { messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

export function sessionSummaryTemplate(
  subjectName: string,
  sessionNumber: number,
  /** Session type as named by the LMS (lecture, lab, …). Caller-localized, placed verbatim. */
  sessionType: string,
  presentCount: number,
  absentCount: number,
  totalEnrolled: number,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const attendanceRate = totalEnrolled > 0 ? Math.round((presentCount / totalEnrolled) * 100) : 0;
  const rateColor = attendanceRate >= 70 ? LIGHT.success : attendanceRate >= 50 ? LIGHT.warning : LIGHT.danger;

  return (
    emailDocumentOpen(t.sessionSummary.documentTitle(appName)) +
    emailHeader(t.sessionSummary.headerTitle, t.sessionSummary.badge) +
    emailContentOpen() +
    emailGreeting(subjectName) +
    emailInstruction(escapeHtml(t.sessionSummary.sessionLine(sessionNumber, sessionType))) +
    emailStats([
      { value: String(presentCount), label: t.sessionSummary.statPresent, color: LIGHT.success },
      { value: String(absentCount), label: t.sessionSummary.statAbsent, color: LIGHT.danger },
      { value: String(totalEnrolled), label: t.sessionSummary.statEnrolled },
    ]) +
    /* html */ `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin-bottom:6px;">
        <tr>
          <td style="font-size:13px;color:${LIGHT.textMuted};">${t.sessionSummary.attendanceRate}</td>
          <td align="right" style="font-size:13px;font-weight:700;color:${rateColor};">${attendanceRate}%</td>
        </tr>
      </table>
      <div style="height:8px;border-radius:999px;background:${LIGHT.bgSunk};overflow:hidden;margin-bottom:20px;">
        <div style="height:8px;border-radius:999px;background:${rateColor};width:${Math.min(100, Math.max(0, attendanceRate))}%;"></div>
      </div>
    ` +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function sessionSummaryText(
  subjectName: string,
  sessionNumber: number,
  sessionType: string,
  presentCount: number,
  absentCount: number,
  totalEnrolled: number,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const attendanceRate = totalEnrolled > 0 ? Math.round((presentCount / totalEnrolled) * 100) : 0;
  return [
    t.sessionSummary.textHeading(sessionNumber, subjectName, sessionType),
    "",
    t.sessionSummary.textPresent(presentCount),
    t.sessionSummary.textAbsent(absentCount),
    t.sessionSummary.textEnrolled(totalEnrolled),
    t.sessionSummary.textRate(attendanceRate),
  ].join("\n");
}
