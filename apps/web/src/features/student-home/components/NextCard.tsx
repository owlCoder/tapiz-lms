import { useNavigate } from "react-router-dom";
import { CheckCircle, Clock, Pin, QrCode, Scan } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { agendaTargetPath } from "../../agenda";
import type { Deadline } from "../models/deadlines";

interface NextCardProps {
  /** A session that takes attendance right now, when there is one. */
  open: { subject: { name: string }; session: { sessionType: string; sessionNumber: number }; recorded: boolean } | null;
  next: Deadline | null;
}

/**
 * The one thing to act on. An open attendance session wins; otherwise the next obligation from the
 * agenda. The system holds no class timetable, so none is invented here.
 */
export function NextCard({ open, next }: NextCardProps) {
  const { t } = useNamespace("dashboard");
  const { t: agenda } = useNamespace("agenda");
  const navigate = useNavigate();

  const action = (label: string, icon: React.ReactNode, onClick: () => void, quiet = false) => (
    <button type="button" className={`home-next__action ${quiet ? "is-quiet" : ""}`} onClick={onClick}>
      {icon}
      {label}
    </button>
  );

  let badge = t("studentHome.nextBadge");
  let title = t("studentHome.nothingTitle");
  let meta: React.ReactNode = <span>{t("studentHome.nothingText")}</span>;
  let primary = action(t("studentHome.scan"), <Scan size={17} aria-hidden />, () => navigate("/dashboard/scan"));

  if (open) {
    badge = t("studentHome.liveBadge");
    title = `${open.subject.name}, ${open.session.sessionType.toLocaleLowerCase(dateLocale())}`;
    meta = (
      <span className="home-next__meta-item">
        <Clock size={15} aria-hidden />
        {t("studentHome.sessionNumber", { number: open.session.sessionNumber })}
      </span>
    );
    primary = open.recorded ? (
      <p className="home-next__done">
        <CheckCircle size={17} aria-hidden />
        {t("studentHome.liveDone")}
      </p>
    ) : (
      action(t("studentHome.liveScan"), <Scan size={17} aria-hidden />, () => navigate("/dashboard/scan"))
    );
  } else if (next) {
    const { item, due } = next;
    title = item.kind === "office_hours" ? agenda("kind.office_hours") : item.title;
    meta = (
      <>
        <span className="home-next__meta-item">
          <Clock size={15} aria-hidden />
          {due.toLocaleString(dateLocale(), { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
        </span>
        {item.location && (
          <span className="home-next__meta-item">
            <Pin size={15} aria-hidden />
            {item.location}
          </span>
        )}
        {item.subjectName && <span className="home-next__meta-item">{item.subjectName}</span>}
      </>
    );
    primary = action(t("studentHome.view"), null, () => navigate(agendaTargetPath(item)));
  }

  return (
    <section className="home-next" aria-label={badge}>
      <p className="home-next__badge">
        <Clock size={13} aria-hidden />
        {badge}
      </p>
      <h2>{title}</h2>
      <p className="home-next__meta">{meta}</p>
      <div className="mt-auto flex flex-col gap-2 pt-4">
        {primary}
        {action(t("studentHome.myQr"), <QrCode size={16} aria-hidden />, () => navigate("/dashboard/my-qr"), true)}
      </div>
    </section>
  );
}
