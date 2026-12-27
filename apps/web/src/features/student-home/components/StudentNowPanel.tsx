import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Clock, Pin, QrCode, ScanLine } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { NowCard } from "../../../shared/components/ui/days/NowCard";
import { NOW_FACT, NOW_OUTLINE, NOW_PRIMARY } from "../../../shared/components/ui/days/nowCardStyles";
import { dateLocale } from "../../../utils/date";
import type { StudentEvent } from "../models/events";

interface StudentNowPanelProps {
  /** A session that takes attendance right now, when there is one. */
  open: { subject: { name: string }; session: { sessionType: string; sessionNumber: number }; recorded: boolean } | null;
  next: StudentEvent | null;
}

/**
 * The one accent card of the page. An open attendance session wins; otherwise the next thing ahead.
 * The app holds no class timetable, so none is shown.
 */
export function StudentNowPanel({ open, next }: StudentNowPanelProps) {
  const { t } = useNamespace("dashboard");
  const scan = (
    <Link to="/dashboard/scan" className={NOW_OUTLINE}><ScanLine size={16} />{t("studentHome.now.scan")}</Link>
  );
  const myQr = (
    <Link to="/dashboard/scan?code=1" className={NOW_OUTLINE}><QrCode size={16} />{t("studentHome.now.myQr")}</Link>
  );

  if (open) {
    return (
      <NowCard
        chip={t(open.recorded ? "studentHome.now.recorded" : "studentHome.now.live")}
        chipIcon={open.recorded ? <Check size={13} /> : <Clock size={13} />}
        title={open.subject.name}
        text={t("studentHome.now.session", { type: open.session.sessionType, number: open.session.sessionNumber })}
      >
        {!open.recorded && (
          <Link to="/dashboard/scan" className={NOW_PRIMARY}><ScanLine size={16} />{t("studentHome.now.record")}</Link>
        )}
        <div className="flex flex-wrap gap-2">{myQr}</div>
      </NowCard>
    );
  }

  if (!next) {
    return (
      <NowCard chip={t("studentHome.now.next")} chipIcon={<Clock size={13} />} title={t("studentHome.now.emptyTitle")} text={t("studentHome.now.emptyText")}>
        <Link to="/dashboard/scan" className={NOW_PRIMARY}><ScanLine size={16} />{t("studentHome.now.scan")}</Link>
        <div className="flex flex-wrap gap-2">{myQr}</div>
      </NowCard>
    );
  }

  const kind = t(`overview.agenda.${next.kind}`);
  return (
    <NowCard
      chip={t("studentHome.now.next")}
      chipIcon={<Clock size={13} />}
      title={next.title || kind}
      text={[next.title && kind, next.subjectName].filter(Boolean).join(" · ")}
      meta={
        <>
          <span className={NOW_FACT}>
            <Clock size={14} />
            {next.at.toLocaleString(dateLocale(), { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
          </span>
          {next.location && <span className={NOW_FACT}><Pin size={14} />{next.location}</span>}
        </>
      }
    >
      {next.to && (
        <Link to={next.to} className={NOW_PRIMARY}>
          {next.action ? <ArrowRight size={16} /> : <BookOpen size={16} />}
          {t(`studentHome.action.${next.action ?? "view"}`)}
        </Link>
      )}
      <div className="flex flex-wrap gap-2">{scan}{myQr}</div>
    </NowCard>
  );
}
