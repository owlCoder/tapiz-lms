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

export function licenseExpiryReminderTemplate(
  key: string,
  plan: "starter" | "pro" | "institution",
  expiresAt: string | null,
  daysUntilExpiry: number,
  appName = "Tapiz",
): string {
  const planLabel = licensePlanLabel(plan);
  const expiryLabel = licenseExpiryLabel(expiresAt);

  return (
    emailDocumentOpen(`Licenca uskoro ističe · ${appName}`) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · Licenca`,
      "Licenca uskoro ističe",
      LIGHT.warning,
      LIGHT.warningSoft,
      LIGHT.warning,
    ) +
    emailContentOpen() +
    emailGreeting("Poštovani korisniče,") +
    emailInstruction(
      `Vaša licenca za ${appName} ističe za <strong>${daysUntilExpiry} ${daysUntilExpiry === 1 ? "dan" : "dana"}</strong>, na datum <strong style="color:${LIGHT.primary};">${expiryLabel}</strong>.`,
      LIGHT.warning,
    ) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:12px 16px;margin:20px 0;font-size:13px;color:${LIGHT.textSecondary};">
        <div style="margin:4px 0;">Plan: <strong style="color:${LIGHT.primary};">${planLabel}</strong></div>
        <div style="margin:4px 0;">Licencni ključ: <strong style="font-family:'SF Mono','Fira Code','Courier New',monospace;">${key}</strong></div>
      </div>
    ` +
    emailWarning("Kontaktirajte administratora institucije na vreme kako biste izbegli prekid pristupa nakon isteka licence.") +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}
