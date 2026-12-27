import { useState } from "react";
import { BookOpen, Button, Panel, UserPlus, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SelfEnrollmentDialog } from "../../subjects";
import { SubjectRow, type SubjectRowProps } from "./SubjectRow";

/** Attendance and points of every enrolled subject, and the way to enrol in another. */
export function SubjectsPanel({ rows }: { rows: SubjectRowProps[] }) {
  const { t } = useNamespace("dashboard");
  const [enrolling, setEnrolling] = useState(false);

  return (
    <>
      <Panel
        title={t("studentHome.subjects.title")}
        icon={<BookOpen size={17} />}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={<UserPlus size={14} />}
            aria-haspopup="dialog"
            onClick={() => setEnrolling(true)}
          >
            {t("studentHome.subjects.enroll")}
          </Button>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            surface={false}
            size="compact"
            className="border-t border-(--tapiz-card-border)"
            icon={<BookOpen />}
            title={t("studentHome.subjects.empty")}
            description={t("studentHome.subjects.emptyHint")}
            action={<Button size="sm" variant="primary" icon={<UserPlus size={15} />} onClick={() => setEnrolling(true)}>{t("studentHome.subjects.enroll")}</Button>}
          />
        ) : (
          <ul>
            {rows.map((row) => <SubjectRow key={row.subject.id} {...row} />)}
          </ul>
        )}
      </Panel>
      {enrolling && <SelfEnrollmentDialog onClose={() => setEnrolling(false)} />}
    </>
  );
}
