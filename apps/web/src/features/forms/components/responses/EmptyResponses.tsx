import { Button, Copy, EmptyState, FormIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function EmptyResponses({ onCopyLink }: { onCopyLink: () => void }) {
  const { t } = useNamespace("forms");
  return (
    <EmptyState
      size="compact"
      surface={false}
      icon={<FormIcon size={20} />}
      title={t("noResponses")}
      description={t("noResponsesHint")}
      action={<Button variant="secondary" icon={<Copy size={14} />} onClick={onCopyLink}>{t("copyPublicLink")}</Button>}
    />
  );
}
