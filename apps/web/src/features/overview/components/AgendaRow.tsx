import { Link, useNavigate } from "react-router-dom";
import { Button } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { AgendaChip } from "../../../shared/components/ui/days/AgendaChip";
import { AgendaLine } from "../../../shared/components/ui/days/AgendaLine";
import { dateLocale, formatTime } from "../../../utils/date";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import type { TeacherEvent, TeacherEventKind } from "../models/calendar";

const PAGE: Record<Exclude<TeacherEventKind, "holiday">, string> = {
  session: assistantRoutes.attendance,
  officeHours: assistantRoutes.officeHours,
  exam: assistantRoutes.exams,
  practical: assistantRoutes.practical,
  quiz: assistantRoutes.quizzes,
};

/** One thing on one day: when, what, and how far along it is. */
export function AgendaRow({ event, today }: { event: TeacherEvent; today: boolean }) {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();
  const holiday = event.kind === "holiday";
  const current = today && event.kind === "session";
  const kind = t(`overview.agenda.${event.kind}`, { number: event.sessionNumber });
  const until = holiday && event.endsAt ? event.endsAt.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" }) : null;
  const time = (date: Date) => formatTime(date.toISOString());
  const title = event.title || kind;
  const detail = [
    event.title && kind,
    event.subjectName,
    event.kind === "officeHours" && event.endsAt && `${time(event.at)} – ${time(event.endsAt)}`,
    until && `– ${until}`,
    event.location,
  ].filter(Boolean).join(" · ");

  const end = () => {
    if (current) return <Button size="sm" variant="secondary" onClick={() => navigate(assistantRoutes.attendance)}>{t("overview.open")}</Button>;
    if (event.count === null) return null;
    if (event.kind === "session") return <AgendaChip>{t("overview.agenda.present", { count: event.count, total: event.enrolled })}</AgendaChip>;
    if (event.kind === "practical" && event.enrolled !== null) return <AgendaChip>{t("overview.agenda.handedIn", { count: event.count, total: event.enrolled })}</AgendaChip>;
    if (event.count === 0 || event.kind === "practical") return null;
    return <AgendaChip>{t(`overview.agenda.${event.kind}Count`, { count: event.count })}</AgendaChip>;
  };

  return (
    <AgendaLine
      kind={event.kind}
      time={holiday ? "" : time(event.at)}
      current={current}
      title={event.kind === "holiday" ? title : <Link to={PAGE[event.kind]} className="hover:underline">{title}</Link>}
      detail={detail}
      end={end()}
    />
  );
}
