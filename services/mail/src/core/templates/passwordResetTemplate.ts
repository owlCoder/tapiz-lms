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

export function passwordResetTemplate(link: string, appName = "Tapiz", logoUrl?: string | null): string {
  return (
    emailDocumentOpen(`Resetovanje lozinke · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Resetovanje lozinke`, "Zahtev za promenu lozinke", undefined, undefined, undefined, logoUrl) +
    emailContentOpen() +
    emailGreeting("Poštovani korisniče,") +
    emailInstruction("Primili smo zahtev za resetovanje lozinke na Vašem nalogu. Kliknite na dugme ispod da biste kreirali novu lozinku.") +
    emailButton(link, "Resetovanje lozinke") +
    /* html */ `
      <div style="text-align:center;margin-bottom:20px;">
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:7px 16px;font-size:12px;color:${LIGHT.textSecondary};">
          Link ističe za <strong style="color:${LIGHT.warning};">30 minuta</strong>
        </div>
      </div>
    ` +
    emailLinkFallback(link) +
    emailWarning("Ukoliko niste zatražili resetovanje lozinke, možete bezbedno zanemariti ovu poruku. Vaša lozinka neće biti promenjena.") +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
