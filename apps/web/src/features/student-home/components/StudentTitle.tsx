import { useNavigate } from "react-router-dom";
import { Button, Calendar, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { DayTitle } from "../../../shared/components/ui/days/DayTitle";

/** The student's greeting with the two pages that gather all subjects. */
export function StudentTitle({ now, firstName }: { now: Date; firstName: string }) {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();

  return (
    <DayTitle now={now} firstName={firstName}>
      {/* A phone has both pages in its bottom bar. */}
      <div className="hidden gap-2 sm:flex">
      <Button variant="secondary" icon={<Table size={16} />} onClick={() => navigate("/dashboard/grades")}>{t("studentHome.allPoints")}</Button>
      <Button variant="secondary" icon={<Calendar size={16} />} onClick={() => navigate("/dashboard/agenda")}>{t("studentHome.allDeadlines")}</Button>
      </div>
    </DayTitle>
  );
}
