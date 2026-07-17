import { LIGHT } from "../colors";

function fmtMinor(minorValue: number, currency: string): string {
  const negative = minorValue < 0;
  const abs = Math.abs(minorValue);
  const major = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${negative ? "-" : ""}${major.toLocaleString("de-DE")},${String(frac).padStart(2, "0")} ${currency}`;
}

export function invoiceTemplate(
  options: {
    number: string;
    buyerName: string;
    totalMinor: number;
    currency: string;
    dueDate?: string | null;
    isCreditNote?: boolean;
    appName?: string;
  },
): string {
  const { number, buyerName, totalMinor, currency, dueDate, isCreditNote, appName = "Tapiz Labs" } = options;
  const docLabel = isCreditNote ? "Knjižno odobrenje" : "Faktura";
  const total = fmtMinor(totalMinor, currency);

  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${docLabel} ${number} · ${appName}</title>
</head>
<body style="margin:0;padding:0;background:${LIGHT.bgPage};font-family:'Inter',Arial,Helvetica,sans-serif;color:${LIGHT.textPrimary};">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <div style="background:${LIGHT.bgSurface};border:1px solid ${LIGHT.border};border-radius:16px;padding:28px 24px;">
      <h1 style="font-size:20px;margin:0 0 8px;font-weight:700;letter-spacing:-0.03em;">${docLabel} ${number}</h1>
      <p style="font-size:14px;line-height:1.6;color:${LIGHT.textSecondary};margin:0 0 16px;">
        Poštovani,<br/>
        u prilogu Vam dostavljamo dokument <strong>${docLabel.toLowerCase()} ${number}</strong>
        za <strong>${buyerName}</strong>.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;background:${LIGHT.bgSurfaceMuted};border-radius:12px;">
        <tr>
          <td style="padding:12px 14px;font-size:14px;color:${LIGHT.textMuted};">${isCreditNote ? "Iznos odobrenja" : "Za uplatu"}</td>
          <td style="padding:12px 14px;font-size:16px;font-weight:700;text-align:right;color:${LIGHT.primary};">${total}</td>
        </tr>
        ${dueDate ? `<tr><td style="padding:0 14px 12px;font-size:14px;color:${LIGHT.textMuted};">Rok plaćanja</td><td style="padding:0 14px 12px;font-size:14px;text-align:right;color:${LIGHT.textSecondary};">${dueDate}</td></tr>` : ""}
      </table>
      <p style="font-size:13px;line-height:1.6;color:${LIGHT.textMuted};margin:16px 0 0;">
        Dokument u PDF prilogu je zvanični računovodstveni dokument.
        Ako niste očekivali ovu poruku, možete je bezbedno zanemariti.
      </p>
    </div>
    <p style="font-size:12px;color:${LIGHT.textDisabled};margin:20px 0 0;text-align:center;">${appName}</p>
  </div>
</body>
</html>`;
}
