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
import type { TimetableChangeNoticeKind } from "../../models/SendTimetableChangeNoticeBody";

const CHANGE_TYPE_LABEL: Record<string, string> = {
  swap_instructor: "zamena izvođača",
  change_room: "promena prostorije",
  change_time: "promena termina",
  cancel_entry: "otkazivanje termina",
  other: "izmena",
};

const COPY: Record<TimetableChangeNoticeKind, { badge: string; lead: string }> = {
  approved: {
    badge: "Zahtev za izmenu rasporeda odobren",
    lead: "Vaš zahtev za izmenu rasporeda je odobren i primenjen na raspored.",
  },
  rejected: {
    badge: "Zahtev za izmenu rasporeda odbijen",
    lead: "Vaš zahtev za izmenu rasporeda je odbijen.",
  },
};

export function timetableChangeNoticeTemplate(
  kind: TimetableChangeNoticeKind,
  subjectName: string,
  changeType: string,
  decisionNote: string | undefined,
  appName = "Tapiz Labs",
): string {
  const { badge, lead } = COPY[kind];
  const accent = kind === "approved" ? LIGHT.success : LIGHT.danger;
  const accentSoft = kind === "approved" ? LIGHT.successSoft : LIGHT.dangerSoft;
  const typeLabel = CHANGE_TYPE_LABEL[changeType] ?? changeType;

  return (
    emailDocumentOpen(`${badge} · ${appName}`) +
    emailHeader(`<span style="color:${LIGHT.primary};">${appName}</span> · Raspored nastave`, badge, accent, accentSoft, accent) +
    emailContentOpen() +
    emailGreeting("Poštovani,") +
    emailInstruction(
      `${lead}<br /><br /><strong>${subjectName}</strong> — ${typeLabel}` +
        (decisionNote ? `<br /><br />${decisionNote}` : ""),
      accent,
    ) +
    emailContentClose() +
    emailFooter(appName) +
    emailDocumentClose()
  );
}

export function timetableChangeNoticeText(
  kind: TimetableChangeNoticeKind,
  subjectName: string,
  changeType: string,
  decisionNote?: string,
): string {
  const { lead } = COPY[kind];
  const typeLabel = CHANGE_TYPE_LABEL[changeType] ?? changeType;
  return [
    "Poštovani,",
    "",
    lead,
    "",
    `${subjectName} — ${typeLabel}`,
    ...(decisionNote ? ["", decisionNote] : []),
  ].join("\n");
}
