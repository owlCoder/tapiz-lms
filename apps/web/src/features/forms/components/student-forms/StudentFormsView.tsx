import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useStudentForms } from "../../hooks/useFormQueries";
import { StudentFormsList } from "./StudentFormsList";
import { StudentFormFill } from "./StudentFormFill";

interface StudentFormsViewProps {
  subjectId: number;
}

/**
 * Student-facing forms for a subject: lists the open, subject-linked forms and
 * drills into a single form to fill it (or review the answer already submitted).
 */
export function StudentFormsView({ subjectId }: StudentFormsViewProps) {
  const { t } = useNamespace("forms");
  const [openFormId, setOpenFormId] = useState<number | null>(null);
  const { data: forms = [], isLoading } = useStudentForms(subjectId);

  if (openFormId != null) {
    return (
      <StudentFormFill
        formId={openFormId}
        subjectId={subjectId}
        onBack={() => setOpenFormId(null)}
      />
    );
  }

  return (
    <StudentFormsList
      forms={forms}
      isLoading={isLoading}
      emptyLabel={t("student.empty")}
      respondedLabel={t("student.responded")}
      notRespondedLabel={t("student.notResponded")}
      openUntilLabel={t("student.openUntil")}
      fillLabel={t("student.fill")}
      viewMyAnswerLabel={t("student.viewMyAnswer")}
      onOpen={setOpenFormId}
    />
  );
}
