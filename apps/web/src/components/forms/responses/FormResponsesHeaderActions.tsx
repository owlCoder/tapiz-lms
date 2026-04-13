import { Button } from "../../ui/forms/Button";
import * as Icon from "../../icons";

interface FormResponsesHeaderActionsProps {
  onCopyLink: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  onBack: () => void;
  hasResponses: boolean;
  exportingExcel: boolean;
  exportingPdf: boolean;
}

export function FormResponsesHeaderActions({
  onCopyLink,
  onExportExcel,
  onExportPdf,
  onBack,
  hasResponses,
  exportingExcel,
  exportingPdf,
}: FormResponsesHeaderActionsProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={onCopyLink}>
        Kopiraj link
      </Button>
      {hasResponses && (
        <>
          <Button
            variant="secondary"
            icon={<Icon.Download size={14} />}
            onClick={onExportExcel}
            loading={exportingExcel}
          >
            Izvoz u Excel
          </Button>
          <Button
            variant="secondary"
            icon={<Icon.Download size={14} />}
            onClick={onExportPdf}
            loading={exportingPdf}
          >
            Izvoz u PDF
          </Button>
        </>
      )}
      <Button variant="secondary" icon={<Icon.ChevronLeft size={14} />} onClick={onBack}>
        Nazad
      </Button>
    </div>
  );
}