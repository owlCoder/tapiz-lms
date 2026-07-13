import { useTranslation } from "react-i18next";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import * as Icon from "@tapizlabs/ui";
import { materialService } from "@tapizlabs/sdk/materials";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
import { timeAgo } from "./utils";

interface MaterialCardProps {
  material: MaterialSummaryDto;
}

export function MaterialCard({ material }: MaterialCardProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("materials.downloadError")), false);
    }
  };

  return (
    <div className="rounded-lg border border-border-hi bg-ink-200">
      <div className="flex items-start gap-3 px-4 py-3">
        <div className="mt-0.5 shrink-0 rounded-md border border-primary-300/12 bg-primary-300/8 p-2">
          <Icon.Layers size={14} className="text-primary-300" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-sm font-semibold text-txt-1">{material.title}</span>

          {material.description && <p className="text-xs text-txt-3">{material.description}</p>}

          <div className="flex items-center gap-3 text-[11px] text-txt-4">
            <span>{timeAgo(material.createdAt)}</span>
            {material.attachmentCount > 0 && (
              <span className="flex items-center gap-1">
                <Icon.FileText size={10} />
                {material.attachmentCount} {material.attachmentCount === 1 ? "fajl" : "fajlova"}
              </span>
            )}
          </div>

          {material.attachments.length > 0 && (
            <div className="mt-0.5">
              <MaterialAttachmentList attachments={material.attachments} onDownload={handleDownload} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

