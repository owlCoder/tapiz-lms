import { Check, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SessionTypePanel } from "./SessionTypePanel";
import type { PerTypeData } from "./types";

/** Attendance of the subject, one card for each kind of teaching. */
export function AttendanceByTypePanel({ perTypeDataList }: { perTypeDataList: PerTypeData[] }) {
  const { t } = useNamespace(["dashboard", "attendance"]);

  if (perTypeDataList.length === 0) {
    return <EmptyState icon={<Check size={22} />} title={t("student.attendance.noSessions")} description={t("student.attendance.noSessionsHint")} />;
  }

  return (
    <div className={`grid items-start gap-3 ${perTypeDataList.length > 1 ? "xl:grid-cols-2" : ""}`}>
      {perTypeDataList.map((data) => <SessionTypePanel key={data.type} data={data} />)}
    </div>
  );
}
