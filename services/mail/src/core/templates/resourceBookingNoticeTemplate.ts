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
import { formatShortDate, formatTime, messagesFor, type EmailLocale } from "../i18n";
import type { ResourceBookingNoticeKind } from "../../models/SendResourceBookingNoticeBody";
import { BRAND } from "../brand";

/** `31.12.2026. · 09:00–10:30`, in the recipient's locale and in Belgrade time. */
function formatRange(startTime: string, endTime: string, locale: EmailLocale): string {
  const date = formatShortDate(startTime, locale);
  const from = formatTime(startTime, locale);
  const to = formatTime(endTime, locale);
  if (!date || !from || !to) return "";
  return `${date} · ${from}–${to}`;
}

export function resourceBookingNoticeTemplate(
  kind: ResourceBookingNoticeKind,
  /** Room or equipment name from the LMS — user data, placed verbatim. */
  resourceName: string,
  startTime: string,
  endTime: string,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const { badge, lead } = t.resourceBooking[kind];
  const accent = kind === "approved" ? LIGHT.success : kind === "rejected" ? LIGHT.danger : LIGHT.warning;
  const range = formatRange(startTime, endTime, locale);

  return (
    emailDocumentOpen(t.resourceBooking.documentTitle(badge, appName)) +
    emailHeader(t.resourceBooking.headerTitle, badge, accent) +
    emailContentOpen() +
    emailGreeting(t.common.greetingFormal) +
    emailInstruction(lead) +
    /* html */ `
      <div style="margin:0 0 20px;padding:14px 16px;border:1px solid ${LIGHT.border};border-radius:14px;">
        <div style="font-size:15px;line-height:22px;font-weight:600;color:${LIGHT.textPrimary};">${escapeHtml(resourceName)}</div>
        <div style="font-size:13px;line-height:20px;color:${LIGHT.textMuted};">${escapeHtml(range)}</div>
      </div>
    ` +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function resourceBookingNoticeText(
  kind: ResourceBookingNoticeKind,
  resourceName: string,
  startTime: string,
  endTime: string,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingFormal,
    "",
    t.resourceBooking[kind].lead,
    "",
    resourceName,
    formatRange(startTime, endTime, locale),
  ].join("\n");
}
