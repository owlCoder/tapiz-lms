import { emailBaseStyles, emailFooter } from "../emailLayout";

export function twoFactorTemplate(code: string, appName = "Tapiz"): string {
  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dvofaktorski kod autentifikacije · ${appName}</title>
  <style>
    ${emailBaseStyles()}

    .code-card {
      background: var(--bg-surface-muted);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 8px 20px 16px;
      text-align: center;
      margin: 20px 0 24px;
    }

    .code-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-weight: 700;
      color: var(--primary);
      display: inline-block;
      padding: 4px 10px;
      margin-top: 8px;
      border-radius: 999px;
      background: var(--primary-soft);
      border: 1px solid var(--primary-soft-border);
    }

    .code {
      font-family: 'SF Mono', 'Fira Code', 'Courier New', monospace;
      font-size: 44px;
      font-weight: 700;
      letter-spacing: 12px;
      color: var(--primary);
      padding: 16px 4px 8px;
      word-break: break-word;
      text-align: center;
    }

    .validity {
      font-size: 12px;
      background: var(--primary-soft);
      border: 1px solid var(--primary-soft-border);
      border-radius: 999px;
      padding: 7px 16px;
      text-align: center;
      display: inline-block;
      margin: 10px auto 0;
      color: var(--text-secondary);
    }

    .validity strong {
      color: var(--primary);
      font-weight: 600;
    }

    @media (max-width: 520px) {
      .code { font-size: 34px; letter-spacing: 7px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2><span>${appName}</span> · Dvofaktorska autentifikacija</h2>
      <div class="badge">Sigurnosni pristupni kod</div>
    </div>
    <div class="content">
      <div class="greeting">Poštovani korisniče,</div>
      <div class="instruction">
        U nastavku se nalazi Vaš jednokratni kod za prijavljivanje.
      </div>

      <div class="code-card">
        <div class="code">${code}</div>
        <div class="code-label">Verifikacioni kod</div>
      </div>

      <div style="text-align: center;">
        <div class="validity">
          Ovaj kod ističe za <strong>15 minuta</strong>
        </div>
      </div>

      <div class="warning">
        Nemojte nikome otkrivati ovaj kod. ${appName} Vas nikada neće pitati za Vaš jednokratni kod.
      </div>

      <p style="font-size: 12px; color: var(--text-disabled); margin-top: 20px; text-align: center;">
        Ukoliko niste pokušali da se prijavite, možete bezbedno zanemariti ovu poruku.
      </p>
    </div>
    ${emailFooter(appName)}
  </div>
</body>
</html>`;
}
