import { useTranslation } from "react-i18next";
import { MaterialAttachmentList } from "../MaterialAttachmentList";
import { materialService } from "@stative/sdk/materials";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import type { MaterialSummaryDto } from "../../models/MaterialSummaryDto";
import { timeAgo } from "./utils";

interface MaterialCardProps {
  material: MaterialSummaryDto;
}

export function MaterialCard({ material }: MaterialCardProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("materials.downloadError")), false);
    }
  };

  return (
    <li className="flex flex-col gap-1.5 border-t border-(--tapiz-card-border) px-4 py-3 [contain-intrinsic-size:auto_90px] [content-visibility:auto]">
      <span className="text-sm font-semibold text-txt-1">{material.title}</span>
      {material.description && <p className="text-sm text-txt-3">{material.description}</p>}
      <p className="text-xs text-txt-4">
        {timeAgo(material.createdAt)}
        {material.attachmentCount > 0 && ` · ${t("materials.fileCount", { count: material.attachmentCount })}`}
      </p>
      {material.attachments.length > 0 && <MaterialAttachmentList attachments={material.attachments} onDownload={handleDownload} disabled={storageOff} />}
    </li>
  );
}
