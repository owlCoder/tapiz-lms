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
//  that survives Gmail's sanitizer. The <style> block only narrows
//  the paddings on phones.
//
//  Anything a person typed (names, subjects, notes) goes through
//  `escapeHtml` before it reaches the markup. The block helpers below
//  take plain text and escape it themselves.
// ──────────────────────────────────────────────────────────────────

const FONT = "'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'SF Mono','JetBrains Mono',Consolas,'Courier New',monospace";

export function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A URL inside an attribute: nothing in it may close the attribute, `&` stays as it is. */
function attributeUrl(href: string): string {
  return href.replace(/"/g, "%22").replace(/</g, "%3C").replace(/>/g, "%3E");
}

export function emailDocumentOpen(title: string): string {
  return /* html */ `<!DOCTYPE html>
<html style="color-scheme:only light;">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(title)}</title>
  <style>
    @media (max-width: 480px) {
      .tz-inset { padding-left: 20px !important; padding-right: 20px !important; }
      .tz-title { font-size: 26px !important; line-height: 32px !important; }
      .tz-mosaic { display: none !important; }
      .tz-digit { width: 36px !important; line-height: 48px !important; margin: 0 2px !important; font-size: 24px !important; }
      .tz-digit-group { margin-left: 10px !important; }
      .tz-button { width: 100% !important; }
      .tz-button a { display: block !important; padding-left: 12px !important; padding-right: 12px !important; }
    }
  </style>
</head>
<body bgcolor="${LIGHT.bgSurface}" style="margin:0;padding:0;background:${LIGHT.bgSurface};font-family:${FONT};line-height:1.55;color:${LIGHT.textPrimary};-webkit-text-size-adjust:100%;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${LIGHT.bgSurface}" style="width:100%;border-collapse:collapse;background:${LIGHT.bgSurface};">
    <tr>
      <td align="center">
        <!--[if mso]><table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:640px;border-collapse:collapse;text-align:left;">
          <tr>
            <td>`;
}

export function emailDocumentClose(): string {
  return /* html */ `
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** A few tiles of the mark's squares, the only ornament. Hidden on phones. */
function mosaic(): string {
  const rows = [
    [null, LIGHT.accentLight, LIGHT.primarySoft, LIGHT.accent, LIGHT.accentLight, LIGHT.textPrimary],
    [LIGHT.primarySoft, null, LIGHT.accent, LIGHT.primarySoftBorder, LIGHT.textPrimary, LIGHT.accentLight],
    [null, LIGHT.primarySoft, null, LIGHT.accentLight, LIGHT.primarySoft, LIGHT.accent],
  ];
  const body = rows
    .map((fills) => `<tr>${fills
      .map((fill) => `<td width="10" height="10" style="width:10px;height:10px;padding:0;font-size:1px;line-height:10px;border-radius:3px;${fill ? `background:${fill};` : ""}">&nbsp;</td>`)
      .join("")}</tr>`)
    .join("");
  return `<table aria-hidden="true" role="presentation" cellspacing="3" cellpadding="0" border="0" align="right" style="border-collapse:separate;border-spacing:3px;">${body}</table>`;
}

export function emailHeader(titleHtml: string, badgeLabel: string, accent: string = LIGHT.primary, accentSoft: string = LIGHT.primarySoft, _accentSoftBorder: string = LIGHT.primarySoftBorder, _logoUrl?: string | null): string {
  const titleParts = titleHtml.split(" · ");
  const messageTitle = titleParts.length > 1 ? titleParts.slice(1).join(" · ") : titleHtml;
  return /* html */ `
    <div class="tz-inset" style="padding:28px 32px 0;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="width:52px;vertical-align:middle;">${emailLogo()}</td>
          <td style="vertical-align:middle;font-size:18px;line-height:24px;font-weight:700;letter-spacing:-0.02em;color:${LIGHT.textPrimary};">${BRAND.product}</td>
          <td class="tz-mosaic" align="right" style="vertical-align:middle;">${mosaic()}</td>
        </tr>
      </table>
    </div>
    <div class="tz-inset" style="padding:36px 32px 0;">
      <p style="margin:0 0 14px;"><span style="display:inline-block;padding:4px 12px;border-radius:999px;background:${accentSoft};font-size:11px;line-height:17px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${accent};">${badgeLabel}</span></p>
      <h1 class="tz-title" style="margin:0;font-size:34px;line-height:40px;font-weight:700;letter-spacing:-0.03em;color:${LIGHT.textPrimary};">${messageTitle}</h1>
    </div>`;
}

export function emailContentOpen(): string {
  return /* html */ `<div class="tz-inset" style="padding:22px 32px 8px;overflow-wrap:anywhere;">`;
}

export function emailContentClose(): string {
  return `</div>`;
}

/** `text` is plain text: it usually carries the reader's name. */
export function emailGreeting(text: string): string {
  return /* html */ `<p style="margin:0 0 8px;font-size:16px;line-height:25px;font-weight:600;color:${LIGHT.textPrimary};">${escapeHtml(text)}</p>`;
}

export function emailInstruction(html: string, _accent: string = LIGHT.primary): string {
  return /* html */ `<p style="margin:0 0 22px;font-size:16px;line-height:26px;color:${LIGHT.textSecondary};">${html}</p>`;
}

export function emailButton(href: string, label: string, bg: string = LIGHT.accent, color: string = LIGHT.onPrimary): string {
  return /* html */ `
    <table class="tz-button" role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px;border-collapse:separate;">
      <tr><td align="center" bgcolor="${bg}" style="border-radius:12px;background:${bg};mso-padding-alt:15px 30px;">
        <a href="${attributeUrl(href)}" style="display:inline-block;padding:15px 30px;font-size:15px;line-height:20px;font-weight:700;color:${color};text-decoration:none;border-radius:12px;">${label}<span aria-hidden="true" style="padding-left:12px;">&#8594;&#65038;</span></a>
      </td></tr>
    </table>`;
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
    <p style="margin:0 0 20px;font-size:13px;line-height:20px;color:${LIGHT.textMuted};word-break:break-all;">
      ${label}<br />
      <a href="${attributeUrl(href)}" style="color:${LIGHT.primary};">${escapeHtml(href)}</a>
    </p>`;
}

/** A tinted note with a round "!" mark. */
export function emailWarning(html: string): string {
  return /* html */ `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;margin:4px 0 20px;background:${LIGHT.warningSoft};border:1px solid ${LIGHT.warningBorder};border-radius:16px;">
      <tr>
        <td width="18" valign="top" aria-hidden="true" style="width:18px;padding:15px 0 14px 14px;"><span style="display:block;width:16px;line-height:16px;border:1px solid ${LIGHT.warning};border-radius:50%;font-size:11px;font-weight:700;color:${LIGHT.warning};text-align:center;">!</span></td>
        <td style="padding:13px 14px 13px 10px;font-size:13px;line-height:21px;color:${LIGHT.textSecondary};">${html}</td>
      </tr>
    </table>`;
}

/** Quiet supporting line. */
export function emailMuted(html: string): string {
  return /* html */ `<p style="margin:0 0 16px;font-size:13px;line-height:20px;color:${LIGHT.textMuted};">${html}</p>`;
}

/**
 * A one-time code, one tile per digit in two groups. The tiles are inline with nothing between
 * them, so a copied code still pastes as one number.
 */
export function emailCode(code: string, caption: string): string {
  const tiles = [...code]
    .map((digit, index) => {
      const second = index === Math.ceil(code.length / 2);
      return `<span class="tz-digit${second ? " tz-digit-group" : ""}" style="display:inline-block;width:46px;line-height:60px;margin:0 3px 0 ${second ? 16 : 3}px;background:${LIGHT.bgSurface};border:1px solid ${LIGHT.primarySoftBorder};border-bottom:3px solid ${LIGHT.accent};border-radius:12px;font-family:${MONO};font-size:30px;font-weight:700;color:${LIGHT.textPrimary};text-align:center;">${escapeHtml(digit)}</span>`;
    })
    .join("");
  return /* html */ `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;margin:4px 0 16px;">
      <tr><td align="center" style="padding:6px 0 8px;">
        <div dir="ltr" style="white-space:nowrap;">${tiles}</div>
        <div style="margin-top:12px;font-size:11px;line-height:16px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${LIGHT.primary};">${caption}</div>
      </td></tr>
    </table>`;
}

/** Label and value pairs, one per row. */
export function emailDetails(rows: ReadonlyArray<{ label: string; value: string }>): string {
  const body = rows
    .map(({ label, value }, i) => {
      const line = i === 0 ? "" : `border-top:1px solid ${LIGHT.border};`;
      return /* html */ `
      <tr>
        <td style="${line}padding:13px 18px;width:36%;vertical-align:top;font-size:13px;line-height:20px;color:${LIGHT.textMuted};">${escapeHtml(label)}</td>
        <td style="${line}padding:13px 18px 13px 6px;vertical-align:top;font-size:14px;line-height:20px;font-weight:600;color:${LIGHT.textPrimary};overflow-wrap:anywhere;">${escapeHtml(value)}</td>
      </tr>`;
    })
    .join("");
  return /* html */ `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="${LIGHT.bgSurfaceMuted}" style="width:100%;border-collapse:separate;border-spacing:0;margin:4px 0 22px;background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:16px;">${body}</table>`;
}

/** Large figures side by side. */
export function emailStats(stats: ReadonlyArray<{ label: string; value: string; color?: string }>): string {
  const width = Math.floor(100 / stats.length);
  const cells = stats
    .map(({ label, value, color }, i) => /* html */ `
      <td width="${width}%" align="center" style="${i === 0 ? "" : `border-left:1px solid ${LIGHT.primarySoftBorder};`}padding:18px 6px;vertical-align:top;">
        <div style="font-size:30px;line-height:36px;font-weight:700;letter-spacing:-0.02em;color:${color ?? LIGHT.accent};">${escapeHtml(value)}</div>
        <div style="margin-top:4px;font-size:11px;line-height:16px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:${LIGHT.textMuted};">${escapeHtml(label)}</div>
      </td>`)
    .join("");
  return /* html */ `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="${LIGHT.primarySoft}" style="width:100%;border-collapse:separate;border-spacing:0;margin:4px 0 22px;background:${LIGHT.primarySoft};border-radius:16px;"><tr>${cells}</tr></table>`;
}

export interface EmailListRow {
  title: string;
  subtitle: string;
  /** Right-hand value. */
  value: string;
  valueColor?: string;
  /** Short highlighted addition to the subtitle. */
  flag?: string;
}

/** A titled list of records in one bordered block, the way the app shows them. */
export function emailList(heading: string, rows: ReadonlyArray<EmailListRow>): string {
  const body = rows
    .map(({ title, subtitle, value, valueColor, flag }, i) => {
      const line = i === 0 ? "" : `border-top:1px solid ${LIGHT.border};`;
      const flagged = flag ? ` &nbsp;·&nbsp; <span style="font-weight:600;color:${LIGHT.danger};">${escapeHtml(flag)}</span>` : "";
      return /* html */ `
      <tr>
        <td style="${line}padding:13px 18px;vertical-align:middle;overflow-wrap:anywhere;">
          <div style="font-size:14px;line-height:20px;font-weight:700;color:${LIGHT.textPrimary};">${escapeHtml(title)}</div>
          <div style="font-size:12px;line-height:18px;color:${LIGHT.textMuted};">${escapeHtml(subtitle)}${flagged}</div>
        </td>
        <td align="right" style="${line}padding:13px 14px 13px 6px;vertical-align:middle;white-space:nowrap;"><span style="display:inline-block;padding:5px 11px;border-radius:999px;background:${LIGHT.bgSurfaceMuted};font-size:14px;line-height:18px;font-weight:700;color:${valueColor ?? LIGHT.textPrimary};">${escapeHtml(value)}</span></td>
      </tr>`;
    })
    .join("");
  const title = heading
    ? `<p style="margin:6px 0 10px;font-size:11px;line-height:16px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${LIGHT.textMuted};">${escapeHtml(heading)}</p>`
    : "";
  return /* html */ `${title}<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;margin:0 0 22px;border:1px solid ${LIGHT.border};border-radius:16px;">${body}</table>`;
}

/**
 * Footer copy comes from the same catalogue as the rest of the message.
 *
 * `footerCopy` is injected rather than imported here because `src/core/i18n` imports this module for
 * `EmailLocale` — reaching back into it would be a cycle. Templates already hold the catalogue.
 */
export interface EmailFooterCopy {
  notice: string;
  misdirected: string;
  contact: string;
  visit: string;
  privacy: string;
  terms: string;
  copyright: (year: number) => string;
}

/** Who to write to, then a tinted block with the fine print. Always the last block of a template. */
export function emailFooter(_appName: string, copy: EmailFooterCopy): string {
  const link = (href: string, text: string, style = "") =>
    `<a href="${href}" style="font-weight:700;color:${LIGHT.textPrimary};text-decoration:underline;${style}">${text}</a>`;
  const fine = `margin:0 0 6px;font-size:12px;line-height:19px;color:${LIGHT.textSecondary};`;
  return /* html */ `
    <div class="tz-inset" style="padding:4px 32px 0;">
      <div style="border-top:1px solid ${LIGHT.border};padding:22px 0 20px;">
        <p style="margin:0 0 4px;font-size:12px;line-height:18px;color:${LIGHT.textMuted};"><strong style="color:${LIGHT.textPrimary};">${BRAND.product}</strong> · ${BRAND.poweredBy}</p>
        <p style="margin:0;font-size:14px;line-height:22px;color:${LIGHT.textPrimary};">${copy.contact} ${link(`mailto:${BRAND.supportEmail}`, BRAND.supportEmail)} ${copy.visit} ${link(BRAND.websiteUrl, BRAND.websiteLabel, "white-space:nowrap;")}.</p>
      </div>
    </div>
    <div class="tz-inset" style="padding:0 32px 28px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="${LIGHT.primarySoft}" style="width:100%;border-collapse:separate;background:${LIGHT.primarySoft};border-radius:20px;">
        <tr><td style="padding:20px 22px 18px;">
          <p style="${fine}">${copy.notice}</p>
          <p style="${fine}">${copy.misdirected}</p>
          <p style="margin:12px 0 10px;font-size:12px;line-height:19px;">${link(BRAND.privacyUrl, copy.privacy, "display:inline-block;margin:0 18px 4px 0;")}${link(BRAND.termsUrl, copy.terms, "display:inline-block;margin:0 0 4px;")}</p>
          <p style="margin:0;font-size:11px;line-height:17px;color:${LIGHT.textMuted};">${copy.copyright(new Date().getFullYear())}</p>
        </td></tr>
      </table>
    </div>`;
}
