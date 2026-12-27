import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useStudentForms } from "../../hooks/useFormQueries";
import { StudentFormsList } from "./StudentFormsList";
import { StudentFormFill } from "./StudentFormFill";

interface StudentFormsViewProps {
  subjectId: number;
  initialFormId?: number;
}

/**
 * Student-facing forms for a subject: lists the open, subject-linked forms and
 * drills into a single form to fill it (or review the answer already submitted).
 */
export function StudentFormsView({ subjectId, initialFormId }: StudentFormsViewProps) {
  const { t } = useNamespace("forms");
  const [openFormId, setOpenFormId] = useState<number | null>(null);
  const [dismissedInitialFormId, setDismissedInitialFormId] = useState<number | null>(null);
  const { data: forms = [], isLoading } = useStudentForms(subjectId);
  const focusedInitialFormId = initialFormId !== dismissedInitialFormId && initialFormId && forms.some((form) => form.id === initialFormId)
    ? initialFormId
    : null;
  const selectedFormId = openFormId ?? focusedInitialFormId;

  if (selectedFormId != null) {
    return (
      <StudentFormFill
        formId={selectedFormId}
        subjectId={subjectId}
        onBack={() => { setOpenFormId(null); setDismissedInitialFormId(initialFormId ?? null); }}
      />
    );
  }

  return (
    <StudentFormsList
      forms={forms}
      isLoading={isLoading}
      emptyLabel={t("student.empty")}
      emptyHint={t("student.emptyHint")}
      respondedLabel={t("student.responded")}
      notRespondedLabel={t("student.notResponded")}
      openUntilLabel={t("student.openUntil")}
      fillLabel={t("student.fill")}
      viewMyAnswerLabel={t("student.viewMyAnswer")}
      onOpen={(formId) => { setDismissedInitialFormId(null); setOpenFormId(formId); }}
    />
  );
}
