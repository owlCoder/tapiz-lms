import type { ContentType } from "@tapizlabs/sdk/content-library";
import { useNamespace } from "../../../i18n/useNamespace";

export function useContentTypeLabels(): Record<ContentType, string> {
  const { t } = useNamespace(["contentLibrary", "common"]);
  return {
    document: t("common:nav.documents"),
    deck: t("common:nav.slides"),
    form: t("common:nav.forms"),
    material: t("common:nav.materials"),
    quiz: t("contentLibrary.types.quiz"),
    practical_activity: t("contentLibrary.types.practicalActivity"),
  };
}
