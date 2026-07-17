import { emailBaseStyles, emailFooter } from "../emailLayout";

export function passwordResetTemplate(link: string, appName = "Tapiz"): string {
  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Resetovanje lozinke · ${appName}</title>
  <style>
    ${emailBaseStyles()}

    .validity {
      font-size: 12px;
      background: var(--primary-soft);
      border: 1px solid var(--primary-soft-border);
      border-radius: 999px;
      padding: 7px 16px;
      text-align: center;
      display: inline-block;
      margin: 0 auto;
      color: var(--text-secondary);
    }

    .validity strong {
      color: var(--warning);
      font-weight: 600;
    }

    .validity-wrapper {
      text-align: center;
      margin-bottom: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2><span>${appName}</span> · Resetovanje lozinke</h2>
      <div class="badge">Zahtev za promenu lozinke</div>
    </div>
    <div class="content">
      <div class="greeting">Poštovani korisniče,</div>
      <div class="instruction">
        Primili smo zahtev za resetovanje lozinke na Vašem nalogu. Kliknite na dugme ispod da biste kreirali novu lozinku.
      </div>

      <div class="btn-wrapper">
        <a href="${link}" class="btn">Resetovanje lozinke</a>
      </div>

      <div class="validity-wrapper">
        <div class="validity">
          Link ističe za <strong>30 minuta</strong>
        </div>
      </div>

      <div class="link-fallback">
        Ukoliko dugme ne radi, kopirajte sledeći link u pregledač:<br />
        <a href="${link}">${link}</a>
      </div>

      <div class="warning">
        Ukoliko niste zatražili resetovanje lozinke, možete bezbedno zanemariti ovu poruku. Vaša lozinka neće biti promenjena.
      </div>
    </div>
    ${emailFooter(appName)}
  </div>
</body>
</html>`;
}
