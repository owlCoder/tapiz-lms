import { useState } from "react";
import { useTranslation } from "react-i18next";
import { materialService } from "@tapizlabs/sdk/materials";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { getApiErrorStatus } from "../../../shared/hooks/apiErrorDetails";

interface DownloadArchiveButtonProps {
  subjectId: number;
}

/** Downloads every (visible) material attachment of the subject as one ZIP. */
export function DownloadArchiveButton({ subjectId }: DownloadArchiveButtonProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await materialService.downloadArchive(subjectId);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `materijali-${subjectId}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      // Error body arrives as a Blob (responseType: "blob"), so no structured code - 404 means "no attachments".
      const status = getApiErrorStatus(err);
      showToast(status === 404 ? t("materials.archiveEmpty") : t("materials.archiveError"), false);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="md"
      icon={<Icon.Download size={14} />}
      loading={downloading}
      onClick={handleDownload}
    >
      {t("materials.downloadArchive")}
    </Button>
  );
}
