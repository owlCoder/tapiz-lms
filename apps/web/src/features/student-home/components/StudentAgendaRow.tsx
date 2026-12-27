import { Link, useNavigate } from "react-router-dom";
import { Button, Edit, Play, ScanLine, Upload } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { AgendaChip } from "../../../shared/components/ui/days/AgendaChip";
import { AgendaLine } from "../../../shared/components/ui/days/AgendaLine";
import { dateLocale, formatTime } from "../../../utils/date";
import type { StudentEvent } from "../models/events";

const ICONS = {
  start: <Play size={14} />,
  handIn: <Upload size={14} />,
  fillIn: <Edit size={14} />,
  register: <Edit size={14} />,
  scan: <ScanLine size={14} />,
};

/** One thing on one day, with the button or the word that says how it stands for the student. */
export function StudentAgendaRow({ event, today }: { event: StudentEvent; today: boolean }) {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();
  const holiday = event.kind === "holiday";
  const kind = t(`overview.agenda.${event.kind}`, { number: event.sessionNumber });
  const time = (date: Date) => formatTime(date.toISOString());
  const title = event.title || kind;
  const detail = [
    event.title && !holiday && kind,
    event.subjectName,
    event.sessionType,
    event.kind === "officeHours" && event.endsAt && `${time(event.at)} – ${time(event.endsAt)}`,
    holiday && event.endsAt && `${kind} – ${event.endsAt.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" })}`,
    event.location,
  ].filter(Boolean).join(" · ");

  const end = () => {
    if (event.action) {
      const label = t(`studentHome.action.${event.action}`);
      return (
        <Button
          size="sm"
          variant={event.action === "scan" ? "primary" : "secondary"}
          icon={ICONS[event.action]}
          aria-label={`${label}: ${title}`}
          onClick={() => navigate(event.action === "scan" ? "/dashboard/scan" : event.to!)}
        >
          {label}
        </Button>
      );
    }
    return event.state ? <AgendaChip>{t(`studentHome.state.${event.state}`)}</AgendaChip> : null;
  };

  return (
    <AgendaLine
      kind={event.kind}
      time={holiday ? "" : time(event.at)}
      current={today && event.action === "scan"}
      title={event.to ? <Link to={event.to} className="hover:underline">{title}</Link> : title}
      detail={detail}
      end={end()}
    />
  );
}
