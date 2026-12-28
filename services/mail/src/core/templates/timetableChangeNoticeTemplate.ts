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
  escapeHtml,
} from "../emailLayout";
import { messagesFor, type EmailLocale, type EmailMessages } from "../i18n";
import type { TimetableChangeNoticeKind } from "../../models/SendTimetableChangeNoticeBody";
import { BRAND } from "../brand";

/**
 * Names the change type, falling back to the raw value for a type this service does not know.
 *
 * The fallback is deliberate: `changeType` is a free string on the wire, so a type added in the LMS
 * before it is added here should still produce a readable mail rather than an empty dash.
 */
function changeTypeLabel(changeType: string, t: EmailMessages): string {
  return t.timetableChange.changeType[changeType] ?? changeType;
}

export function timetableChangeNoticeTemplate(
  kind: TimetableChangeNoticeKind,
  subjectName: string,
  changeType: string,
  /** Free-text note written by the approver — user content, never translated. */
  decisionNote: string | undefined,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const { badge, lead } = t.timetableChange[kind];
  const accent = kind === "approved" ? LIGHT.success : LIGHT.danger;
  const typeLabel = changeTypeLabel(changeType, t);

  return (
    emailDocumentOpen(t.timetableChange.documentTitle(badge, appName)) +
    emailHeader(t.timetableChange.headerTitle, badge, accent) +
    emailContentOpen() +
    emailGreeting(t.common.greetingFormal) +
    emailInstruction(lead) +
    /* html */ `
      <div style="margin:0 0 20px;padding:14px 16px;border:1px solid ${LIGHT.border};border-radius:14px;">
        <div style="font-size:15px;line-height:22px;font-weight:600;color:${LIGHT.textPrimary};">${escapeHtml(subjectName)}</div>
        <div style="font-size:13px;line-height:20px;color:${LIGHT.textMuted};">${escapeHtml(typeLabel)}</div>
        ${decisionNote ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid ${LIGHT.border};font-size:14px;line-height:22px;color:${LIGHT.textSecondary};white-space:pre-line;">${escapeHtml(decisionNote)}</div>` : ""}
      </div>
    ` +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function timetableChangeNoticeText(
  kind: TimetableChangeNoticeKind,
  subjectName: string,
  changeType: string,
  decisionNote?: string,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingFormal,
    "",
    t.timetableChange[kind].lead,
    "",
    `${subjectName} — ${changeTypeLabel(changeType, t)}`,
    ...(decisionNote ? ["", decisionNote] : []),
  ].join("\n");
}
