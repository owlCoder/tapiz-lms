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

export interface InvoiceReminderData {
  number: string;
  buyerName?: string | null;
  totalMinor: number;
  currency: string;
  dueDate?: string | null;
  /** How many days the invoice is past its due date. */
  daysOverdue: number;
  /** 1-based reminder number; tone escalates with it. */
  stage: number;
}

function formatAmount(totalMinor: number, currency: string): string {
  const major = totalMinor / 100;
  return `${new Intl.NumberFormat("sr-RS", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(major)} ${currency}`;
}

function formatDate(value?: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("sr-RS", { dateStyle: "long" }).format(date);
}

/**
 * Tone by stage. The first notice assumes the invoice was simply missed; only the last one
 * mentions consequences, because leading with a threat over a week-old invoice reads badly and
 * most late payments are oversights.
 */
function stageCopy(stage: number, daysOverdue: number): { badge: string; lead: string; warning: string } {
  if (stage <= 1) {
    return {
      badge: "Podsetnik za plaćanje",
      lead: `Podsećamo Vas da faktura još uvek nije evidentirana kao plaćena. Rok plaćanja je istekao pre ${daysOverdue} ${daysOverdue === 1 ? "dan" : "dana"}.`,
      warning: "Ukoliko ste uplatu već izvršili, zanemarite ovu poruku — evidentiranje može potrajati koji dan.",
    };
  }
  if (stage === 2) {
    return {
      badge: "Druga opomena",
      lead: `Faktura je i dalje neplaćena, ${daysOverdue} ${daysOverdue === 1 ? "dan" : "dana"} nakon isteka roka plaćanja.`,
      warning: "Molimo Vas da izvršite uplatu ili nas obavestite ukoliko postoji problem sa fakturom.",
    };
  }
  return {
    badge: "Poslednja opomena",
    lead: `Ovo je poslednja opomena za neplaćenu fakturu, ${daysOverdue} ${daysOverdue === 1 ? "dan" : "dana"} nakon isteka roka plaćanja.`,
    warning: "Ukoliko uplata ne bude evidentirana, pristup uslugama vezanim za ovu fakturu može biti obustavljen. Kontaktirajte nas ako želite da dogovorimo dinamiku plaćanja.",
  };
}

export function invoiceReminderTemplate(data: InvoiceReminderData, appName = "Tapiz"): string {
  const copy = stageCopy(data.stage, data.daysOverdue);
  const greeting = data.buyerName ? `Poštovani, ${data.buyerName},` : "Poštovani,";

  return (
    emailDocumentOpen(`Neplaćena faktura ${data.number} · ${appName}`) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · Faktura`,
      copy.badge,
      LIGHT.warning,
      LIGHT.warningSoft,
      LIGHT.warning,
    ) +
    emailContentOpen() +
    emailGreeting(greeting) +
    emailInstruction(copy.lead, LIGHT.warning) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:18px 20px;margin:20px 0 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">Faktura</div>
        <div style="font-size:15px;color:${LIGHT.textPrimary};margin-bottom:14px;">${data.number}</div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">Iznos</div>
        <div style="font-size:22px;font-weight:700;color:${LIGHT.primary};margin-bottom:14px;">${formatAmount(data.totalMinor, data.currency)}</div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">Rok plaćanja</div>
        <div style="font-size:15px;color:${LIGHT.textPrimary};">${formatDate(data.dueDate)}</div>
      </div>
    ` +
    emailWarning(copy.warning) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function invoiceReminderText(data: InvoiceReminderData, appName = "Tapiz"): string {
  const copy = stageCopy(data.stage, data.daysOverdue);
  return [
    data.buyerName ? `Poštovani, ${data.buyerName},` : "Poštovani,",
    "",
    copy.lead,
    "",
    `Faktura: ${data.number}`,
    `Iznos: ${formatAmount(data.totalMinor, data.currency)}`,
    `Rok plaćanja: ${formatDate(data.dueDate)}`,
    "",
    copy.warning,
    "",
    appName,
  ].join("\n");
}
