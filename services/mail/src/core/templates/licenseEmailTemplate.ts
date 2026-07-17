import { emailBaseStyles, emailFooter } from "../emailLayout";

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
    ? `Probna licenca važi do <strong>${expiryLabel}</strong>.`
    : expiresAt
      ? `Licenca važi do <strong>${expiryLabel}</strong>.`
      : "Licenca nema definisan datum isteka.";

  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Licencni ključ · ${appName}</title>
  <style>
    ${emailBaseStyles()}

    .license-card {
      background: var(--bg-surface-muted);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px 20px;
      text-align: center;
      margin: 20px 0 24px;
    }
    .license-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-weight: 700;
      color: var(--primary);
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--primary-soft);
      border: 1px solid var(--primary-soft-border);
    }
    .license-key {
      font-family: 'SF Mono', 'Fira Code', 'Courier New', monospace;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 2px;
      color: var(--primary);
      padding: 18px 4px 10px;
      word-break: break-word;
      text-align: center;
    }
    .meta {
      background: var(--primary-soft);
      border: 1px solid var(--primary-soft-border);
      border-radius: 12px;
      padding: 12px 16px;
      margin: 20px 0;
      font-size: 13px;
      color: var(--text-secondary);
    }
    .meta div { margin: 4px 0; }
    .meta strong { color: var(--primary); font-weight: 600; }
    .cta { text-align: center; margin: 24px 0 10px; }
    .cta span {
      display: inline-block;
      background: var(--primary);
      color: var(--on-primary);
      border-radius: 8px;
      padding: 11px 20px;
      font-size: 13px;
      font-weight: 700;
    }
    @media (max-width: 520px) {
      .license-key { font-size: 18px; letter-spacing: 1px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2><span>${appName}</span> · Licenca</h2>
      <div class="badge">${badge}</div>
    </div>
    <div class="content">
      <div class="greeting">Poštovani korisniče,</div>
      <div class="instruction">
        U nastavku se nalazi licencni ključ za aktivaciju plana u aplikaciji ${appName}.
      </div>

      <div class="license-card">
        <div class="license-label">Licencni ključ</div>
        <div class="license-key">${key}</div>
      </div>

      <div class="meta">
        <div>Plan: <strong>${planLabel}</strong></div>
        <div>Trajanje: ${validityText}</div>
      </div>

      <div class="cta"><span>Unesi ključ u aplikaciji</span></div>

      <div class="warning">
        Čuvajte ovaj ključ bezbedno. Ključ se vezuje za instituciju prilikom aktivacije i može biti opozvan od strane administratora.
      </div>
    </div>
    ${emailFooter(appName)}
  </div>
</body>
</html>`;
}
