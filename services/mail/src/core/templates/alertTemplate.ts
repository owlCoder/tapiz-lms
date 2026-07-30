import { LIGHT } from "../colors";
import {
  emailButton,
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
  emailInstruction,
} from "../emailLayout";
import { messagesFor, type EmailLocale } from "../i18n";

export function alertTemplate(params: {
  appName: string;
  /**
   * What fired the alert, e.g. "New issue". Comes from Sentinel's own vocabulary and is placed
   * verbatim — this service does not own that list, so it cannot translate it.
   */
  trigger: string;
  projectName: string;
  issueTitle: string;
  issueUrl: string;
  timesSeen?: number;
  locale?: EmailLocale;
}): string {
  const { appName, trigger, projectName, issueTitle, issueUrl, timesSeen, locale = "sr" } = params;
  const t = messagesFor(locale);
  const signalSoftBorder = "#b7e9e3";

  return (
    emailDocumentOpen(t.alert.documentTitle(trigger, projectName, appName)) +
    emailHeader(
      `<span style="color:${LIGHT.signal};">${projectName}</span> · ${trigger}`,
      t.alert.badge,
      LIGHT.signal,
      LIGHT.signalSoft,
      signalSoftBorder,
    ) +
    emailContentOpen() +
    emailInstruction(t.alert.instruction(appName, projectName), LIGHT.signal) +
    /* html */ `
      <div style="font-size:15px;font-weight:600;color:${LIGHT.textPrimary};background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:8px;padding:14px 16px;margin-bottom:20px;word-break:break-word;">
        ${issueTitle}
        ${timesSeen ? `<br /><span style="color:${LIGHT.textMuted};font-weight:400;font-size:12px;">${t.alert.timesSeen(timesSeen)}</span>` : ""}
      </div>
    ` +
    emailButton(issueUrl, t.alert.button, LIGHT.signal) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function alertText(params: {
  appName: string;
  trigger: string;
  projectName: string;
  issueTitle: string;
  issueUrl: string;
  timesSeen?: number;
  locale?: EmailLocale;
}): string {
  const { appName, trigger, projectName, issueTitle, issueUrl, timesSeen, locale = "sr" } = params;
  const t = messagesFor(locale);
  return [
    `${appName} — ${trigger}`,
    "",
    t.alert.textProject(projectName),
    issueTitle,
    timesSeen ? t.alert.timesSeen(timesSeen) : "",
    "",
    t.alert.textOpen(issueUrl),
  ]
    .filter(Boolean)
    .join("\n");
}
