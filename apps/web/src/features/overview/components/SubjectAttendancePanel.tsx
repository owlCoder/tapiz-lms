import { useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Button, EmptyState, Panel } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { SubjectRowData } from "../models/overviewData";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import { SubjectAttendanceRow } from "./SubjectAttendanceRow";

/** Attendance of every subject the teacher holds. */
export function SubjectAttendancePanel({ rows }: { rows: SubjectRowData[] }) {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();

  return (
    <Panel title={t("overview.subjects.title")} icon={<BookOpen size={17} />}>
      {rows.length === 0 ? (
        <EmptyState
          surface={false}
          size="compact"
          className="border-t border-(--tapiz-card-border)"
          icon={<BookOpen />}
          title={t("overview.subjects.empty")}
          description={t("overview.subjects.emptyHint")}
          action={<Button size="sm" variant="primary" icon={<ArrowRight size={15} />} onClick={() => navigate(assistantRoutes.courses)}>{t("overview.subjects.emptyAction")}</Button>}
        />
      ) : (
        <ul>
          {rows.map((row) => <SubjectAttendanceRow key={row.id} row={row} />)}
        </ul>
      )}
    </Panel>
  );
}
