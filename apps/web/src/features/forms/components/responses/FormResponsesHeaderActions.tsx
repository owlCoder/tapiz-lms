import { useNamespace } from '../../../../i18n/useNamespace';
import { ActionMenu, type ActionMenuItem } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface FormResponsesHeaderActionsProps {
  onCopyLink: () => void;
  onCopyResultsLink: () => void;
  onToggleResultsPublic: () => void;
  onExportExcel: () => void;
  onExportPdf: () => void;
  hasResponses: boolean;
  isResultsPublic: boolean;
  exportingExcel: boolean;
  exportingPdf: boolean;
  /** What can be done with the form itself, after the exports. */
  extraItems?: ActionMenuItem[];
}

export function FormResponsesHeaderActions({
  onCopyLink,
  onCopyResultsLink,
  onToggleResultsPublic,
  onExportExcel,
  onExportPdf,
  hasResponses,
  isResultsPublic,
  exportingExcel,
  exportingPdf,
  extraItems = [],
}: FormResponsesHeaderActionsProps) {
  const { t } = useNamespace('forms');

  return (
    <ActionMenu
      label={t("responses.actions")}
      icon={<Icon.Ellipsis size={15} />}
      buttonVariant="secondary"
      buttonSize="sm"
      items={[
        {
          key: "copy-link",
          label: t("copyLink"),
          icon: <Icon.Copy size={14} />,
          onSelect: onCopyLink,
        },
        ...(isResultsPublic
          ? [{
              key: "copy-results-link",
              label: t("publicResults.copyLink"),
              icon: <Icon.ExternalLink size={14} />,
              onSelect: onCopyResultsLink,
            }, {
              key: "unshare-results",
              label: t("publicResults.unshare"),
              icon: <Icon.EyeOff size={14} />,
              danger: true,
              onSelect: onToggleResultsPublic,
            }]
          : [{
              key: "share-results",
              label: t("publicResults.shareResults"),
              icon: <Icon.ExternalLink size={14} />,
              disabled: !hasResponses,
              onSelect: onToggleResultsPublic,
            }]),
        {
          key: "export-excel",
          label: t("exportExcel"),
          icon: <Icon.Table size={14} />,
          disabled: !hasResponses,
          loading: exportingExcel,
          onSelect: onExportExcel,
        },
        {
          key: "export-pdf",
          label: t("exportPdf"),
          icon: <Icon.Download size={14} />,
          disabled: !hasResponses,
          loading: exportingPdf,
          onSelect: onExportPdf,
        },
        ...extraItems,
      ]}
    />
  );
}
