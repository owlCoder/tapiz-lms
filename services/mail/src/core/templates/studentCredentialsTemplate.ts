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
  emailLinkFallback,
  emailWarning,
} from "../emailLayout";

export interface StudentCredentials {
  firstName: string;
  email: string;
  /** One-time set-password URL. Callers resolve `setPasswordLink ?? temporaryPassword` first. */
  setPasswordLink: string;
}

/**
 * Welcome mail for an account created on the student's behalf (roster import).
 *
 * The student never chose a password, so the mail leads with what the account is and who made it,
 * then hands over a one-time link they use to set their own password — otherwise it reads like a
 * phishing attempt.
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
      "Još jedan korak do pristupa",
      undefined,
      undefined,
      undefined,
      logoUrl,
    ) +
    emailContentOpen() +
    emailGreeting(`Poštovani/a ${credentials.firstName},`) +
    emailInstruction(
      `${openedBy} Preostalo je još samo da izaberete svoju lozinku i nalog je spreman za korišćenje.`,
    ) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:18px 20px;margin:20px 0 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">Korisničko ime</div>
        <div style="font-size:15px;color:${LIGHT.textPrimary};word-break:break-all;">${credentials.email}</div>
      </div>
    ` +
    emailButton(credentials.setPasswordLink, "Postavite lozinku") +
    emailLinkFallback(credentials.setPasswordLink) +
    emailWarning(
      `Link važi 7 dana i može se iskoristiti samo jednom. Nemojte ga prosleđivati drugima. Ako istekne, novi možete zatražiti na <a href="${loginUrl}" style="color:${LIGHT.primary};">stranici za prijavu</a>.`,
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
    "",
    "Preostalo je još samo da izaberete svoju lozinku. Otvorite sledeći link:",
    credentials.setPasswordLink,
    "",
    "Link važi 7 dana i može se iskoristiti samo jednom. Nemojte ga prosleđivati drugima.",
    `Ako istekne, novi možete zatražiti na stranici za prijavu: ${loginUrl}`,
  ].join("\n");
}
