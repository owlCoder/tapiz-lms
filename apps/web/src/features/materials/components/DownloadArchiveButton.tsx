import { useState } from "react";
import { useTranslation } from "react-i18next";
import { materialService } from "@stative/sdk/materials";
import { Button } from "@stative/ui";
import * as Icon from "@stative/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useFileStorageOff } from "../../../shared/hooks/useFileStorageOff";
import { useStorageErrorText } from "../../../shared/hooks/useStorageErrorText";

interface DownloadArchiveButtonProps {
  subjectId: number;
}

/** Downloads every (visible) material attachment of the subject as one ZIP. */
export function DownloadArchiveButton({ subjectId }: DownloadArchiveButtonProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const [downloading, setDownloading] = useState(false);
  const storageOff = useFileStorageOff();
  const storageErrorText = useStorageErrorText();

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
      // 404 means the subject has no attachments.
      const { status } = err as { status?: number };
      showToast(status === 404 ? t("materials.archiveEmpty") : await storageErrorText(err, t("materials.archiveError")), false);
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
      disabled={storageOff}
      onClick={handleDownload}
    >
      {t("materials.downloadArchive")}
    </Button>
  );
}
