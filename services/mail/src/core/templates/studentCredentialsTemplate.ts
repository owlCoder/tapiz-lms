import { LIGHT } from "../colors";
import {
  emailButton,
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
  emailInstruction,
  emailWarning,
} from "../emailLayout";

export interface StudentCredentials {
  firstName: string;
  email: string;
  temporaryPassword: string;
}

/**
 * Welcome mail for an account created on the student's behalf (roster import).
 *
 * The student never chose this password, so the mail leads with what the account is and who made
 * it, then hands over the credentials — otherwise it reads like a phishing attempt.
 */
export function studentCredentialsTemplate(
  credentials: StudentCredentials,
  loginUrl: string,
  facultyName?: string | null,
  appName = "Tapiz",
  logoUrl?: string | null,
): string {
  const openedBy = facultyName
    ? `Vaš nalog je otvorio ${facultyName}.`
    : "Vaš nalog je otvorila Vaša ustanova.";

  return (
    emailDocumentOpen(`Vaš nalog · ${appName}`) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · Dobrodošli`,
      "Nalog je spreman za prijavu",
      undefined,
      undefined,
      undefined,
      logoUrl,
    ) +
    emailContentOpen() +
    emailGreeting(`Poštovani/a ${credentials.firstName},`) +
    emailInstruction(
      `${openedBy} Za prvu prijavu koristite podatke ispod, a zatim odmah postavite svoju lozinku.`,
    ) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:18px 20px;margin:20px 0 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">Korisničko ime</div>
        <div style="font-size:15px;color:${LIGHT.textPrimary};word-break:break-all;margin-bottom:14px;">${credentials.email}</div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">Privremena lozinka</div>
        <div style="font-family:'SF Mono','Fira Code','Courier New',monospace;font-size:22px;font-weight:700;letter-spacing:2px;color:${LIGHT.primary};word-break:break-all;">${credentials.temporaryPassword}</div>
      </div>
    ` +
    emailButton(loginUrl, "Prijavite se") +
    emailWarning(
      "Privremenu lozinku promenite pri prvoj prijavi i nemojte je nikome prosleđivati.",
    ) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function studentCredentialsText(
  credentials: StudentCredentials,
  loginUrl: string,
  facultyName?: string | null,
  appName = "Tapiz",
): string {
  return [
    `Poštovani/a ${credentials.firstName},`,
    "",
    facultyName
      ? `Vaš nalog na platformi ${appName} otvorio je ${facultyName}.`
      : `Vaš nalog na platformi ${appName} otvorila je Vaša ustanova.`,
    "",
    `Korisničko ime: ${credentials.email}`,
    `Privremena lozinka: ${credentials.temporaryPassword}`,
    "",
    `Prijavite se na: ${loginUrl}`,
    "",
    "Privremenu lozinku promenite pri prvoj prijavi i nemojte je nikome prosleđivati.",
  ].join("\n");
}
