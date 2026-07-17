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
  emailWarning,
} from "../emailLayout";

export function twoFactorTemplate(code: string, appName = "Tapiz"): string {
  return (
    emailDocumentOpen(`Dvofaktorski kod autentifikacije · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Dvofaktorska autentifikacija`, "Sigurnosni pristupni kod") +
    emailContentOpen() +
    emailGreeting("Poštovani korisniče,") +
    emailInstruction("U nastavku se nalazi Vaš jednokratni kod za prijavljivanje.") +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:8px 20px 16px;text-align:center;margin:20px 0 24px;">
        <div style="font-family:'SF Mono','Fira Code','Courier New',monospace;font-size:44px;font-weight:700;letter-spacing:12px;color:${LIGHT.primary};padding:16px 4px 8px;word-break:break-word;text-align:center;">${code}</div>
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:4px 10px;margin-top:8px;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.primary};">Verifikacioni kod</div>
      </div>

      <div style="text-align:center;">
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:7px 16px;font-size:12px;color:${LIGHT.textSecondary};margin:10px auto 0;">
          Ovaj kod ističe za <strong style="color:${LIGHT.primary};">15 minuta</strong>
        </div>
      </div>
    ` +
    emailWarning(`Nemojte nikome otkrivati ovaj kod. ${appName} Vas nikada neće pitati za Vaš jednokratni kod.`) +
    /* html */ `<p style="font-size:12px;color:${LIGHT.textDisabled};margin-top:20px;text-align:center;">Ukoliko niste pokušali da se prijavite, možete bezbedno zanemariti ovu poruku.</p>` +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
