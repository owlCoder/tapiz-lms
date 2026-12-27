import { Link } from "react-router-dom";
import { Check, Clock, Pencil, QrCode, ScanLine, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { NowCard } from "../../../shared/components/ui/days/NowCard";
import { NOW_FACT, NOW_OUTLINE, NOW_PRIMARY } from "../../../shared/components/ui/days/nowCardStyles";
import { dateLocale } from "../../../utils/date";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import type { LatestSession } from "../models/overviewData";

/** The one accent card of the page: take attendance, from where the last session left off. */
export function NowPanel({ session }: { session: LatestSession | null }) {
  const { t } = useNamespace("dashboard");

  return (
    <NowCard
      chip={t("overview.now.chip")}
      chipIcon={<Clock size={13} />}
      title={session ? session.subjectName : t("overview.now.none")}
      text={session
        ? t("overview.now.last", { number: session.sessionNumber, date: session.heldAt.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" }) })
        : t("overview.now.noneHint")}
      meta={session && (
        <>
          <span className={NOW_FACT}><Users size={14} />{t("overview.now.enrolled", { count: session.enrolled })}</span>
          <span className={NOW_FACT}><Check size={14} />{t("overview.now.held", { count: session.held })}</span>
        </>
      )}
    >
      <Link to={assistantRoutes.attendanceQrCode} className={NOW_PRIMARY}>
        <QrCode size={16} />{t("overview.now.openQr")}
      </Link>
      <div className="flex flex-wrap gap-2">
        <Link to={`${assistantRoutes.attendanceQrCode}?scan=1`} className={NOW_OUTLINE}><ScanLine size={16} />{t("overview.now.scan")}</Link>
        <Link to={assistantRoutes.attendance} className={NOW_OUTLINE}><Pencil size={16} />{t("overview.now.manual")}</Link>
      </div>
    </NowCard>
  );
}
