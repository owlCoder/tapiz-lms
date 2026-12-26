import { useNavigate } from "react-router-dom";
import { ArrowRight, Badge, Button, Calendar, Clock, Edit, Play } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { agendaTargetPath } from "../../agenda";
import type { Deadline } from "../models/deadlines";
import { Panel, PanelEmpty } from "./Panel";

const SOON_MS = 3 * 24 * 60 * 60 * 1000;
const SHOWN = 4;

export function DeadlinesCard({ deadlines, now }: { deadlines: Deadline[]; now: Date }) {
  const { t } = useNamespace("dashboard");
  const { t: agenda } = useNamespace("agenda");
  const navigate = useNavigate();

  return (
    <Panel
      title={t("studentHome.deadlines")}
      icon={<Clock size={17} />}
      action={
        <Button variant="secondary" size="sm" icon={<Calendar size={14} />} onClick={() => navigate("/dashboard/agenda")}>
          {t("studentHome.allDeadlines")}
        </Button>
      }
    >
      {deadlines.length === 0 ? (
        <PanelEmpty>{t("studentHome.deadlinesEmpty")}</PanelEmpty>
      ) : (
        <ul className="home-rows">
          {deadlines.slice(0, SHOWN).map(({ item, due }) => {
            const title = item.kind === "office_hours" ? agenda("kind.office_hours") : item.title;
            const open = () => navigate(agendaTargetPath(item));
            return (
              <li key={item.id}>
                <span className={`home-date ${due.getTime() - now.getTime() < SOON_MS ? "is-soon" : ""}`}>
                  <b>{due.getDate()}</b>
                  {due.toLocaleString(dateLocale(), { month: "short" }).replace(".", "")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="home-row__title">{title}</span>
                  <span className="home-row__meta">
                    {item.subjectName ?? agenda(`kind.${item.kind}`)} · {due.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </span>
                {item.kind === "quiz" && item.status === "open" ? (
                  <Button size="sm" icon={<Play size={14} />} onClick={open} aria-label={`${t("studentHome.start")}: ${title}`}>
                    {t("studentHome.start")}
                  </Button>
                ) : item.kind === "exam" && item.status === "upcoming" ? (
                  <Button variant="secondary" size="sm" icon={<Edit size={14} />} onClick={open} aria-label={`${t("studentHome.register")}: ${title}`}>
                    {t("studentHome.register")}
                  </Button>
                ) : (
                  <span className="flex shrink-0 items-center gap-2">
                    {item.status !== "open" && item.status !== "upcoming" && <Badge variant="success">{agenda(`status.${item.status}`)}</Badge>}
                    <Button variant="ghost" size="sm" iconOnly title={agenda("openItem", { title })} icon={<ArrowRight size={16} />} onClick={open} />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
