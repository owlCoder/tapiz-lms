import { LIGHT } from "./colors";

// ──────────────────────────────────────────────────────────────────
//  Shared inline-style email shell — Brand 2.0 "Ink & Ember" (light)
//  Gmail (and many other clients) strip <style> blocks that use CSS
//  custom properties / `*` selectors, so every visual property here
//  is applied inline, element by element — the only rendering path
//  that survives Gmail's sanitizer.
// ──────────────────────────────────────────────────────────────────

export function emailDocumentOpen(title: string): string {
  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:32px 20px;background:${LIGHT.bgPage};font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.5;color:${LIGHT.textPrimary};">
  <div style="max-width:560px;margin:0 auto;background:${LIGHT.bgSurface};border:1px solid ${LIGHT.border};border-radius:16px;overflow:hidden;">`;
}

export function emailDocumentClose(): string {
  return /* html */ `
  </div>
</body>
</html>`;
}

export function emailHeader(titleHtml: string, badgeLabel: string, accent: string = LIGHT.primary, accentSoft: string = LIGHT.primarySoft, accentSoftBorder: string = LIGHT.primarySoftBorder, logoUrl?: string | null): string {
  const logo = logoUrl
    ? /* html */ `<img src="${logoUrl}" alt="" width="40" height="40" style="display:block;margin:0 auto 12px;border-radius:8px;object-fit:contain;" />`
    : "";
  return /* html */ `
    <div style="padding:28px;text-align:center;background:${LIGHT.bgSurfaceMuted};border-bottom:1px solid ${LIGHT.border};">
      ${logo}
      <h2 style="margin:0;font-size:20px;font-weight:700;letter-spacing:-0.03em;color:${LIGHT.textPrimary};">${titleHtml}</h2>
      <div style="display:inline-block;background:${accentSoft};border:1px solid ${accentSoftBorder};border-radius:999px;padding:4px 14px;font-size:11px;font-weight:600;color:${accent};margin-top:12px;">${badgeLabel}</div>
    </div>`;
}

export function emailContentOpen(): string {
  return /* html */ `<div style="padding:32px 28px 28px;">`;
}

export function emailContentClose(): string {
  return `</div>`;
}

export function emailGreeting(text: string): string {
  return /* html */ `<div style="font-size:15px;font-weight:600;color:${LIGHT.textPrimary};margin-bottom:8px;">${text}</div>`;
}

export function emailInstruction(html: string, accent: string = LIGHT.primary): string {
  return /* html */ `<div style="color:${LIGHT.textSecondary};font-size:14px;margin-bottom:24px;border-left:3px solid ${accent};border-radius:4px;padding-left:14px;">${html}</div>`;
}

export function emailButton(href: string, label: string, bg: string = LIGHT.primary, color: string = LIGHT.onPrimary): string {
  return /* html */ `
    <div style="text-align:center;margin:24px 0;">
      <a href="${href}" style="display:inline-block;background:${bg};color:${color};text-decoration:none;font-size:14px;font-weight:700;padding:13px 28px;border-radius:8px;">${label}</a>
    </div>`;
}

export function emailLinkFallback(href: string): string {
  return /* html */ `
    <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:8px;padding:12px 16px;margin:16px 0;font-size:11px;color:${LIGHT.textMuted};word-break:break-all;">
      Ukoliko dugme ne radi, kopirajte sledeći link u pregledač:<br />
      <a href="${href}" style="color:${LIGHT.primary};">${href}</a>
    </div>`;
}

export function emailWarning(html: string): string {
  return /* html */ `<div style="background:${LIGHT.warningSoft};border-left:3px solid ${LIGHT.warning};border-radius:4px;padding:12px 16px;margin:20px 0 16px;font-size:13px;color:${LIGHT.textSecondary};">${html}</div>`;
}

export function emailFooter(appName: string): string {
  return /* html */ `
    <div style="text-align:center;padding:20px 28px 24px;font-size:11px;color:${LIGHT.textDisabled};border-top:1px solid ${LIGHT.border};background:${LIGHT.bgSurfaceMuted};">
      <p style="margin:6px 0;">Automatski generisana poruka · Molimo Vas da ne odgovarate na ovaj e‑mail</p>
      <hr style="margin:10px 0;border:none;height:1px;background:${LIGHT.border};" />
      <p style="margin:6px 0;">© ${new Date().getFullYear()} ${appName} — Sva prava zadržana.</p>
    </div>`;
}
