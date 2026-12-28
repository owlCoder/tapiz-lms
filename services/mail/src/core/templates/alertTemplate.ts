import {
  emailButton,
  emailContentClose,
  emailContentOpen,
  emailDetails,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailHeader,
  emailInstruction,
  emailMuted,
  escapeHtml,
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
  return (
    emailDocumentOpen(t.alert.documentTitle(trigger, projectName, appName)) +
    emailHeader(escapeHtml(trigger), t.alert.badge) +
    emailContentOpen() +
    emailInstruction(t.alert.instruction(escapeHtml(appName), escapeHtml(projectName))) +
    emailDetails([{ label: projectName, value: issueTitle }]) +
    (timesSeen ? emailMuted(t.alert.timesSeen(timesSeen)) : "") +
    emailButton(issueUrl, t.alert.button) +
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
