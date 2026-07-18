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

export function storageQuotaAlertTemplate(
  scopeLabel: string,
  usedPct: number,
  state: "warning" | "exceeded",
  appName = "Tapiz",
): string {
  const badge = state === "exceeded" ? "Kvota skladišta prekoračena" : "Kvota skladišta se približava limitu";
  const accent = state === "exceeded" ? LIGHT.danger : LIGHT.warning;
  const accentSoft = state === "exceeded" ? LIGHT.dangerSoft : LIGHT.warningSoft;
  const pct = Math.round(usedPct);

  return (
    emailDocumentOpen(`${badge} · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Skladište`, badge, accent, accentSoft, accent) +
    emailContentOpen() +
    emailGreeting("Poštovani korisniče,") +
    emailInstruction(
      state === "exceeded"
        ? `Iskorišćenost skladišta za <strong>${scopeLabel}</strong> je dostigla <strong style="color:${accent};">${pct}%</strong> dozvoljene kvote.`
        : `Iskorišćenost skladišta za <strong>${scopeLabel}</strong> je dostigla <strong style="color:${accent};">${pct}%</strong> dozvoljene kvote.`,
      accent,
    ) +
    emailWarning(
      state === "exceeded"
        ? "Novi upload fajlova može biti odbijen dok se ne oslobodi prostor ili poveća kvota. Kontaktirajte administratora sistema."
        : "Razmotrite brisanje nepotrebnih fajlova ili kontaktirajte administratora sistema radi povećanja kvote.",
    ) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
