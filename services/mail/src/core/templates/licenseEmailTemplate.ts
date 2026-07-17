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

function licensePlanLabel(plan: "starter" | "pro" | "institution"): string {
  if (plan === "institution") return "Institution";
  if (plan === "pro") return "Pro";
  return "Starter";
}

function licenseExpiryLabel(expiresAt?: string | null): string {
  if (!expiresAt) return "Bez definisanog isteka";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "Bez definisanog isteka";
  return new Intl.DateTimeFormat("sr-RS", { dateStyle: "long" }).format(date);
}

export function licenseKeyTemplate(
  key: string,
  plan: "starter" | "pro" | "institution",
  expiresAt?: string | null,
  isTrial = false,
  appName = "Tapiz",
): string {
  const planLabel = licensePlanLabel(plan);
  const expiryLabel = licenseExpiryLabel(expiresAt);
  const badge = isTrial ? "Probna licenca" : "Licencni ključ";
  const validityText = isTrial
    ? `Probna licenca važi do <strong style="color:${LIGHT.primary};">${expiryLabel}</strong>.`
    : expiresAt
      ? `Licenca važi do <strong style="color:${LIGHT.primary};">${expiryLabel}</strong>.`
      : "Licenca nema definisan datum isteka.";

  return (
    emailDocumentOpen(`Licencni ključ · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Licenca`, badge) +
    emailContentOpen() +
    emailGreeting("Poštovani korisniče,") +
    emailInstruction(`U nastavku se nalazi licencni ključ za aktivaciju plana u aplikaciji ${appName}.`) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:18px 20px 20px;text-align:center;margin:20px 0 24px;">
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:4px 10px;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.primary};">Licencni ključ</div>
        <div style="font-family:'SF Mono','Fira Code','Courier New',monospace;font-size:24px;font-weight:700;letter-spacing:2px;color:${LIGHT.primary};padding:18px 4px 10px;word-break:break-word;text-align:center;">${key}</div>
      </div>

      <div style="background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:12px;padding:12px 16px;margin:20px 0;font-size:13px;color:${LIGHT.textSecondary};">
        <div style="margin:4px 0;">Plan: <strong style="color:${LIGHT.primary};">${planLabel}</strong></div>
        <div style="margin:4px 0;">Trajanje: ${validityText}</div>
      </div>

      <div style="text-align:center;margin:24px 0 10px;">
        <span style="display:inline-block;background:${LIGHT.primary};color:${LIGHT.onPrimary};border-radius:8px;padding:11px 20px;font-size:13px;font-weight:700;">Unesi ključ u aplikaciji</span>
      </div>
    ` +
    emailWarning("Čuvajte ovaj ključ bezbedno. Ključ se vezuje za instituciju prilikom aktivacije i može biti opozvan od strane administratora.") +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
