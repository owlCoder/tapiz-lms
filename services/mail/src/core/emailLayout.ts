import { DARK, LIGHT } from "./colors";

// ──────────────────────────────────────────────────────────────────
//  Shared theme-aware email shell — Brand 2.0 "Ink & Ember"
//  Light palette is the base (best client support); a
//  @media (prefers-color-scheme: dark) block re-points every custom
//  property to the dark ramp for clients that honor it (Apple Mail,
//  Outlook for Mac/new Outlook, some mobile Gmail).
// ──────────────────────────────────────────────────────────────────

export function emailBaseStyles(): string {
  return /* css */ `
    * { margin: 0; padding: 0; box-sizing: border-box; }

    :root {
      color-scheme: light dark;
      --bg-page: ${LIGHT.bgPage};
      --bg-surface: ${LIGHT.bgSurface};
      --bg-surface-muted: ${LIGHT.bgSurfaceMuted};
      --border: ${LIGHT.border};
      --border-hi: ${LIGHT.borderHi};
      --text-primary: ${LIGHT.textPrimary};
      --text-secondary: ${LIGHT.textSecondary};
      --text-muted: ${LIGHT.textMuted};
      --text-disabled: ${LIGHT.textDisabled};
      --primary: ${LIGHT.primary};
      --primary-hover: ${LIGHT.primaryHover};
      --primary-dark: ${LIGHT.primaryDark};
      --primary-soft: ${LIGHT.primarySoft};
      --primary-soft-border: ${LIGHT.primarySoftBorder};
      --on-primary: ${LIGHT.onPrimary};
      --signal: ${LIGHT.signal};
      --signal-soft: ${LIGHT.signalSoft};
      --success: ${LIGHT.success};
      --success-soft: ${LIGHT.successSoft};
      --warning: ${LIGHT.warning};
      --warning-soft: ${LIGHT.warningSoft};
      --danger: ${LIGHT.danger};
      --danger-soft: ${LIGHT.dangerSoft};
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg-page: ${DARK.bgPage};
        --bg-surface: ${DARK.bgSurface};
        --bg-surface-muted: ${DARK.bgSurfaceMuted};
        --border: ${DARK.border};
        --border-hi: ${DARK.borderHi};
        --text-primary: ${DARK.textPrimary};
        --text-secondary: ${DARK.textSecondary};
        --text-muted: ${DARK.textMuted};
        --text-disabled: ${DARK.textDisabled};
        --primary: ${DARK.primary};
        --primary-hover: ${DARK.primaryHover};
        --primary-dark: ${DARK.primaryDark};
        --primary-soft: ${DARK.primarySoft};
        --primary-soft-border: ${DARK.primarySoftBorder};
        --on-primary: ${DARK.onPrimary};
        --signal: ${DARK.signal};
        --signal-soft: ${DARK.signalSoft};
        --success: ${DARK.success};
        --success-soft: ${DARK.successSoft};
        --warning: ${DARK.warning};
        --warning-soft: ${DARK.warningSoft};
        --danger: ${DARK.danger};
        --danger-soft: ${DARK.dangerSoft};
      }
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg-page);
      margin: 0;
      padding: 32px 20px;
      line-height: 1.5;
      color: var(--text-primary);
    }

    .container {
      max-width: 560px;
      margin: 0 auto;
      background: var(--bg-surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
    }

    .header {
      padding: 28px;
      text-align: center;
      background: var(--bg-surface-muted);
      border-bottom: 1px solid var(--border);
    }

    .header h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: var(--text-primary);
    }

    .header h2 span { color: var(--primary); }

    .badge {
      display: inline-block;
      background: var(--primary-soft);
      border: 1px solid var(--primary-soft-border);
      border-radius: 999px;
      padding: 4px 14px;
      font-size: 11px;
      font-weight: 600;
      color: var(--primary);
      margin-top: 12px;
      letter-spacing: 0.02em;
    }

    .content { padding: 32px 28px 28px; }

    .greeting {
      font-size: 15px;
      font-weight: 600;
      color: var(--text-primary);
      margin-bottom: 8px;
    }

    .instruction {
      color: var(--text-secondary);
      font-size: 14px;
      margin-bottom: 24px;
      border-left: 3px solid var(--primary);
      border-radius: 4px;
      padding-left: 14px;
    }

    .btn-wrapper { text-align: center; margin: 24px 0; }

    .btn {
      display: inline-block;
      background: var(--primary);
      color: var(--on-primary) !important;
      text-decoration: none;
      font-size: 14px;
      font-weight: 700;
      padding: 13px 28px;
      border-radius: 8px;
      letter-spacing: 0.01em;
    }

    .link-fallback {
      background: var(--bg-surface-muted);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px 16px;
      margin: 16px 0;
      font-size: 11px;
      color: var(--text-muted);
      word-break: break-all;
    }

    .link-fallback a { color: var(--primary); }

    .warning {
      background: var(--warning-soft);
      border-left: 3px solid var(--warning);
      border-radius: 4px;
      padding: 12px 16px;
      margin: 20px 0 16px;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .footer {
      text-align: center;
      padding: 20px 28px 24px;
      font-size: 11px;
      color: var(--text-disabled);
      border-top: 1px solid var(--border);
      background: var(--bg-surface-muted);
    }

    .footer p { margin: 6px 0; }

    hr {
      margin: 10px 0;
      border: none;
      height: 1px;
      background: var(--border);
    }

    @media (max-width: 520px) {
      body { padding: 12px; }
      .content { padding: 24px 16px; }
      .header h2 { font-size: 18px; }
      .btn { padding: 11px 20px; font-size: 13px; }
    }
  `;
}

export function emailFooter(appName: string): string {
  return /* html */ `
    <div class="footer">
      <p>Automatski generisana poruka · Molimo Vas da ne odgovarate na ovaj e‑mail</p>
      <hr />
      <p>© ${new Date().getFullYear()} ${appName} — Sva prava zadržana.</p>
    </div>
  `;
}
