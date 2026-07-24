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
} from "../emailLayout";
import type { ResourceBookingNoticeKind } from "../../models/SendResourceBookingNoticeBody";

function formatRange(startTime: string, endTime: string): string {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const dateFmt = new Intl.DateTimeFormat("sr-Latn-RS", { day: "2-digit", month: "2-digit", year: "numeric" });
  const timeFmt = new Intl.DateTimeFormat("sr-Latn-RS", { hour: "2-digit", minute: "2-digit" });
  return `${dateFmt.format(start)} · ${timeFmt.format(start)}–${timeFmt.format(end)}`;
}

const COPY: Record<ResourceBookingNoticeKind, { badge: string; subject: string; lead: string }> = {
  rejected: {
    badge: "Zahtev za rezervaciju odbijen",
    subject: "Zahtev za rezervaciju je odbijen",
    lead: "Vaš zahtev za rezervaciju resursa je odbijen.",
  },
  cancelled: {
    badge: "Rezervacija otkazana",
    subject: "Rezervacija resursa je otkazana",
    lead: "Rezervacija resursa je otkazana.",
  },
  approved: {
    badge: "Zahtev za rezervaciju odobren",
    subject: "Zahtev za rezervaciju je odobren",
    lead: "Vaš zahtev za rezervaciju resursa je odobren i sada je potvrđen.",
  },
};

export function resourceBookingNoticeTemplate(
  kind: ResourceBookingNoticeKind,
  resourceName: string,
  startTime: string,
  endTime: string,
  appName = "Tapiz Labs",
): string {
  const { badge, lead } = COPY[kind];
  const accent = kind === "approved" ? LIGHT.success : kind === "rejected" ? LIGHT.danger : LIGHT.warning;
  const accentSoft = kind === "approved" ? LIGHT.successSoft : kind === "rejected" ? LIGHT.dangerSoft : LIGHT.warningSoft;
  const range = formatRange(startTime, endTime);

  return (
    emailDocumentOpen(`${badge} · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Rezervacija resursa`, badge, accent, accentSoft, accent) +
    emailContentOpen() +
    emailGreeting("Poštovani,") +
    emailInstruction(
      `${lead}<br /><br /><strong>${resourceName}</strong><br />${range}`,
      accent,
    ) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function resourceBookingNoticeText(
  kind: ResourceBookingNoticeKind,
  resourceName: string,
  startTime: string,
  endTime: string,
): string {
  const { lead } = COPY[kind];
  return [
    "Poštovani,",
    "",
    lead,
    "",
    resourceName,
    formatRange(startTime, endTime),
  ].join("\n");
}
