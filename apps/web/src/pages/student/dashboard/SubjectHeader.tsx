import { StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { PerTypeData } from "./types";

interface Props {
  name: string;
  academicYear?: string;
  attendancePct: number | null;
  perTypeDataList: PerTypeData[];
}

/** The subject and, in one line under it, where the student stands with attendance. */
export function SubjectHeader({ name, academicYear, attendancePct, perTypeDataList }: Props) {
  const { t } = useNamespace("dashboard");
  const atRisk = perTypeDataList.some((data) => !data.meetsRequirement || data.examEligibility?.isEligible === false);
  const attended = perTypeDataList.reduce((sum, item) => sum + item.attended, 0);
  const total = perTypeDataList.reduce((sum, item) => sum + item.totalSessions, 0);

  return (
    <div>
      <h1 className="text-xl font-bold tracking-tight text-txt-1 sm:text-2xl">{name}</h1>
      {academicYear && <p className="text-sm tabular-nums text-txt-3">{academicYear}</p>}
      {attendancePct !== null && (
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-txt-3">
          <span>{t("student.bento.recorded", { attended, total })} ({attendancePct}%)</span>
          <StatusBadge variant={atRisk ? "warning" : "success"} label={t(atRisk ? "student.bento.atRisk" : "student.bento.allGood")} />
        </p>
      )}
    </div>
  );
}
