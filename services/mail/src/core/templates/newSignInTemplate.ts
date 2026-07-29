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

export interface NewSignInDetails {
  roleLabel: string;
  signedInAt: string;
  device?: string | null;
  location?: string | null;
  method?: string | null;
}

const UNKNOWN = "Nije poznato";

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return UNKNOWN;
  return date.toLocaleString("sr-Latn-RS", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Belgrade",
  });
}

function detailRows(details: NewSignInDetails): string {
  const rows: Array<[string, string]> = [
    ["Vreme", formatWhen(details.signedInAt)],
    ["Uloga", details.roleLabel],
    ["Uređaj", details.device || UNKNOWN],
    ["Lokacija", details.location || UNKNOWN],
    ["Način prijave", details.method || UNKNOWN],
  ];

  return /* html */ `
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:8px;margin:16px 0;">
      ${rows
        .map(
          ([label, value], i) => /* html */ `
        <tr${i > 0 ? ` style="border-top:1px solid ${LIGHT.border};"` : ""}>
          <td style="padding:10px 16px;font-size:12px;color:${LIGHT.textMuted};white-space:nowrap;">${label}</td>
          <td style="padding:10px 16px;font-size:13px;color:${LIGHT.textPrimary};font-weight:600;text-align:right;">${value}</td>
        </tr>`,
        )
        .join("")}
    </table>`;
}

/**
 * Sent when an account signs in from something its recent history has not seen (#159).
 *
 * The copy deliberately leads with "this was probably you". The common cause of this email is a new
 * phone or a browser reinstall, and an alarming subject line for a routine event trains people to
 * ignore the one that matters.
 */
export function newSignInTemplate(details: NewSignInDetails, appName = "Tapiz"): string {
  return (
    emailDocumentOpen(`Nova prijava na nalog · ${appName}`) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · Bezbednost naloga`,
      "Nova prijava na nalog",
      LIGHT.primary,
      LIGHT.primarySoft,
      LIGHT.primarySoftBorder,
    ) +
    emailContentOpen() +
    emailGreeting("Poštovani,") +
    emailInstruction(
      "Zabeležili smo prijavu na Vaš nalog sa uređaja koji ranije nismo videli. Ako ste to bili Vi, ovu poruku možete slobodno zanemariti.",
    ) +
    detailRows(details) +
    emailWarning(
      "Ako se ne prepoznajete u ovoj prijavi, odmah promenite lozinku i uključite dvofaktorsku potvrdu u podešavanjima naloga.",
    ) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function newSignInText(details: NewSignInDetails): string {
  return [
    "Poštovani,",
    "",
    "Zabeležili smo prijavu na Vaš nalog sa uređaja koji ranije nismo videli.",
    "Ako ste to bili Vi, ovu poruku možete slobodno zanemariti.",
    "",
    `Vreme: ${formatWhen(details.signedInAt)}`,
    `Uloga: ${details.roleLabel}`,
    `Uređaj: ${details.device || UNKNOWN}`,
    `Lokacija: ${details.location || UNKNOWN}`,
    `Način prijave: ${details.method || UNKNOWN}`,
    "",
    "Ako se ne prepoznajete u ovoj prijavi, odmah promenite lozinku i uključite",
    "dvofaktorsku potvrdu u podešavanjima naloga.",
  ].join("\n");
}
