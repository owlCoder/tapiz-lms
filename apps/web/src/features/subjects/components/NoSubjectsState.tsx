import { useNavigate } from "react-router-dom";
import { Book, Button, EmptyState } from "@tapizlabs/ui";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import { useNamespace } from "../../../i18n/useNamespace";

/** A teacher's page that needs a subject, when there is none to work on. */
export function NoSubjectsState() {
  const { t } = useNamespace("common");
  const navigate = useNavigate();

  return (
    <EmptyState
      size="large"
      icon={<Book />}
      title={t("noSubjects.title")}
      description={t("noSubjects.hint")}
      action={<Button variant="primary" icon={<Book size={16} />} onClick={() => navigate(assistantRoutes.courses)}>{t("noSubjects.open")}</Button>}
    />
  );
}
