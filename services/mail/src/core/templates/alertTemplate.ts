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

export function alertTemplate(params: {
  appName: string;
  trigger: string;
  projectName: string;
  issueTitle: string;
  issueUrl: string;
  timesSeen?: number;
}): string {
  const { appName, trigger, projectName, issueTitle, issueUrl, timesSeen } = params;
  const signalSoftBorder = "#f6d9c9";

  return (
    emailDocumentOpen(`${trigger} · ${projectName} · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.signal};">${projectName}</span> · ${trigger}`, "Tapiz Sentinel", LIGHT.signal, LIGHT.signalSoft, signalSoftBorder) +
    emailContentOpen() +
    emailInstruction(`${appName} je detektovao događaj koji zahteva pažnju u projektu <strong>${projectName}</strong>.`, LIGHT.signal) +
    /* html */ `
      <div style="font-size:15px;font-weight:600;color:${LIGHT.textPrimary};background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:8px;padding:14px 16px;margin-bottom:20px;word-break:break-word;">
        ${issueTitle}
        ${timesSeen ? `<br /><span style="color:${LIGHT.textMuted};font-weight:400;font-size:12px;">Viđeno ${timesSeen}×</span>` : ""}
      </div>
    ` +
    emailButton(issueUrl, "Otvori u Sentinel-u", LIGHT.signal) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
