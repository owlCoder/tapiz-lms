import { useNamespace } from '../../../../i18n/useNamespace';
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface FormResponsesHeaderActionsProps {
  onCopyLink: () => void;
  onCopyResultsLink: () => void;
  onToggleResultsPublic: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onBack: () => void;
  hasResponses: boolean;
  isResultsPublic: boolean;
  exportingExcel: boolean;
  exportingPdf: boolean;
}

export function FormResponsesHeaderActions({ onCopyLink, onCopyResultsLink, onToggleResultsPublic, onExportExcel, onExportPdf, onBack, hasResponses, isResultsPublic, exportingExcel, exportingPdf }: FormResponsesHeaderActionsProps) {
  const { t } = useNamespace('forms');
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" icon={<Icon.ChevronLeft size={14} />} onClick={onBack}>
        {t("back")}
      </Button>
      <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={onCopyLink}>
        {t("copyLink")}
      </Button>
      {isResultsPublic ? (
        <>
          <Button variant="secondary" icon={<Icon.ExternalLink size={14} />} onClick={onCopyResultsLink}>
            {t("publicResults.copyLink")}
          </Button>
          <Button variant="danger" icon={<Icon.EyeOff size={14} />} onClick={onToggleResultsPublic}>
            {t("publicResults.unshare")}
          </Button>
        </>
      ) : (
        <Button variant="secondary" icon={<Icon.ExternalLink size={14} />} onClick={onToggleResultsPublic} disabled={!hasResponses}>
          {t("publicResults.shareResults")}
        </Button>
      )}
      <Button variant="secondary" icon={<Icon.Table size={14} />} onClick={onExportExcel} loading={exportingExcel} disabled={!hasResponses}>
        {t("exportExcel")}
      </Button>
      <Button variant="secondary" icon={<Icon.Download size={14} />} onClick={onExportPdf} loading={exportingPdf} disabled={!hasResponses}>
        {t("exportPdf")}
      </Button>
    </div>
  );
}
