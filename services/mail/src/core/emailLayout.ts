import { BRAND } from "./brand";
import { LIGHT } from "./colors";
import { emailLogo } from "./emailLogo";

export const EMAIL_LOCALES = ["sr", "sr-Cyrl", "en", "hu", "fr"] as const;
export type EmailLocale = (typeof EMAIL_LOCALES)[number];

/**
 * Narrows an untrusted value to a supported locale, falling back to `sr`.
 *
 * Every route runs the request body's `locale` through this, so a missing, misspelled or hostile
 * value degrades to the default rather than reaching a template as `undefined`. That fallback is
 * what keeps the API change additive: callers that send no `locale` still get Serbian.
 */
export function resolveEmailLocale(value: unknown): EmailLocale {
  return typeof value === "string" && (EMAIL_LOCALES as readonly string[]).includes(value)
    ? value as EmailLocale
    : "sr";
}

// ──────────────────────────────────────────────────────────────────
//  Shared inline-style email shell — Tapiz LMS (light)
//  Gmail (and many other clients) strip <style> blocks that use CSS
//  custom properties / `*` selectors, so every visual property here
//  is applied inline, element by element — the rendering path
//  that survives Gmail's sanitizer.
// ──────────────────────────────────────────────────────────────────

export function emailDocumentOpen(title: string): string {
  return /* html */ `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${LIGHT.bgPage};font-family:'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif;line-height:1.55;color:${LIGHT.textPrimary};-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;background:${LIGHT.bgPage};">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:560px;border-collapse:separate;background:#ffffff;border:1px solid ${LIGHT.border};border-radius:12px;overflow:hidden;box-shadow:0 4px 18px rgba(16,17,18,0.05);">
          <tr>
            <td>`;
}

export function emailDocumentClose(): string {
  return /* html */ `
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function emailHeader(titleHtml: string, badgeLabel: string, accent: string = LIGHT.primary, _accentSoft: string = LIGHT.primarySoft, _accentSoftBorder: string = LIGHT.primarySoftBorder, _logoUrl?: string | null): string {
  const titleParts = titleHtml.split(" · ");
  const messageTitle = titleParts.length > 1 ? titleParts.slice(1).join(" · ") : titleHtml;
  return /* html */ `
    <div style="padding:24px 32px 22px;background:#ffffff;border-bottom:1px solid ${LIGHT.border};">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
        <tr>
          <td style="width:52px;vertical-align:middle;">${emailLogo(BRAND.product)}</td>
          <td style="vertical-align:middle;">
            <div style="font-size:16px;line-height:1.2;font-weight:750;letter-spacing:-0.015em;color:${LIGHT.textPrimary};">${BRAND.product}</div>
          </td>
        </tr>
      </table>
    </div>
    <div style="padding:34px 32px 8px;text-align:left;background:#ffffff;">
      <div style="font-size:10px;line-height:1.3;font-weight:750;letter-spacing:0.1em;text-transform:uppercase;color:${accent};margin-bottom:12px;">${badgeLabel}</div>
      <h2 style="margin:0;max-width:480px;font-size:25px;line-height:1.24;font-weight:750;letter-spacing:-0.035em;color:${LIGHT.textPrimary};">${messageTitle}</h2>
    </div>`;
}

export function emailContentOpen(): string {
  return /* html */ `<div style="padding:24px 32px 34px;">`;
}

export function emailContentClose(): string {
  return `</div>`;
}

export function emailGreeting(text: string): string {
  return /* html */ `<div style="font-size:15px;line-height:1.5;font-weight:700;color:${LIGHT.textPrimary};margin-bottom:8px;">${text}</div>`;
}

export function emailInstruction(html: string, _accent: string = LIGHT.primary): string {
  return /* html */ `<div style="max-width:480px;color:${LIGHT.textSecondary};font-size:14px;line-height:1.7;margin-bottom:26px;">${html}</div>`;
}

export function emailButton(href: string, label: string, bg: string = LIGHT.accent, color: string = LIGHT.textPrimary): string {
  return /* html */ `
    <div style="text-align:left;margin:24px 0;">
      <a href="${href}" style="display:inline-block;background:${bg};color:${color};text-decoration:none;font-size:13px;line-height:1.2;font-weight:700;padding:13px 19px;border:1px solid ${bg};border-radius:6px;">${label}</a>
    </div>`;
}

/**
 * Copy-paste fallback under a button.
 *
 * `label` is the locale's "if the button does not work…" sentence. It is a required argument rather
 * than an optional one with a Serbian default: this block used to hardcode Serbian, and a default
 * would let a new caller silently reintroduce that in an English or French mail.
 */
export function emailLinkFallback(href: string, label: string): string {
  return /* html */ `
    <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:8px;padding:13px 15px;margin:18px 0;font-size:11px;line-height:1.6;color:${LIGHT.textMuted};word-break:break-all;">
      ${label}<br />
      <a href="${href}" style="color:${LIGHT.primary};font-weight:600;">${href}</a>
    </div>`;
}

export function emailWarning(html: string): string {
  return /* html */ `<div style="background:${LIGHT.warningSoft};border:1px solid #f3e5c9;border-radius:8px;padding:14px 15px;margin:20px 0 14px;font-size:12px;line-height:1.65;color:${LIGHT.textSecondary};">${html}</div>`;
}

/**
 * Footer copy comes from the same catalogue as the rest of the message.
 *
 * `footerCopy` is injected rather than imported here because `src/core/i18n` imports this module for
 * `EmailLocale` — reaching back into it would be a cycle. Templates already hold the catalogue.
 */
export interface EmailFooterCopy {
  notice: string;
  copyright: (year: number) => string;
}

export function emailFooter(_appName: string, copy: EmailFooterCopy): string {
  const link = `color:${LIGHT.textMuted};text-decoration:underline;`;
  return /* html */ `
    <div style="text-align:left;padding:20px 32px 24px;font-size:11px;line-height:1.65;color:${LIGHT.textMuted};border-top:1px solid ${LIGHT.border};background:${LIGHT.bgSurface};">
      <p style="margin:2px 0;">${copy.notice}</p>
      <p style="margin:10px 0 2px;font-weight:700;color:${LIGHT.textPrimary};">${BRAND.poweredBy}</p>
      <p style="margin:2px 0;"><a href="${BRAND.websiteUrl}" style="${link}">${BRAND.websiteLabel}</a> &nbsp;·&nbsp; <a href="mailto:${BRAND.supportEmail}" style="${link}">${BRAND.supportEmail}</a></p>
      <p style="margin:8px 0 2px;color:${LIGHT.textDisabled};">${copy.copyright(new Date().getFullYear())}</p>
    </div>`;
}
