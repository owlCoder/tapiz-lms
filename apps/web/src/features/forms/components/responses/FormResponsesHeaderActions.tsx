import { useNamespace } from '../../../../i18n/useNamespace';
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface FormResponsesHeaderActionsProps {
  onCopyLink: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onBack: () => void;
  hasResponses: boolean;
  exportingExcel: boolean;
  exportingPdf: boolean;
}

export function FormResponsesHeaderActions({ onCopyLink, onExportExcel, onExportPdf, onBack, hasResponses, exportingExcel, exportingPdf }: FormResponsesHeaderActionsProps) {
  const { t } = useNamespace('forms');
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:flex-wrap sm:gap-2">
      <Button variant="secondary" icon={<Icon.ChevronLeft size={14} />} onClick={onBack}>
        {t("forms.back")}
      </Button>
      <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={onCopyLink}>
        {t("forms.copyLink")}
      </Button>
      {hasResponses && (
        <>
          <Button variant="secondary" icon={<Icon.Table size={14} />} onClick={onExportExcel} loading={exportingExcel}>
            {t("forms.exportExcel")}
          </Button>
          <Button variant="secondary" icon={<Icon.Download size={14} />} onClick={onExportPdf} loading={exportingPdf}>
            {t("forms.exportPdf")}
          </Button>
        </>
      )}
    </div>
  );
}
