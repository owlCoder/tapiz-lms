import { useNamespace } from '../../../../i18n/useNamespace';
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface EmptyResponsesProps {
  onCopyLink: () => void;
}

export function EmptyResponses({ onCopyLink }: EmptyResponsesProps) {
  const { t } = useNamespace('forms');
  return (
    <div className="card text-center py-16 text-gray-400">
      <div className="mb-3 opacity-30 flex justify-center">
        <Icon.FormIcon size={44} />
      </div>
      <p className="text-sm font-medium">{t("forms.noResponses")}</p>
      <p className="text-xs mt-1 mb-4">{t("forms.noResponsesHint")}</p>
      <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={onCopyLink}>
        {t("forms.copyPublicLink")}
      </Button>
    </div>
  );
}
