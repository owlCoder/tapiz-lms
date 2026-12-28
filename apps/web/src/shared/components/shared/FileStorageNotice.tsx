import { useTranslation } from "react-i18next";
import { InfoBanner } from "@stative/ui";
import { useFileStorageOff } from "../../hooks/useFileStorageOff";

/** Says why upload and download are disabled; renders nothing while file storage works. */
export function FileStorageNotice({ className }: { className?: string }) {
  const { t } = useTranslation("common");
  const storageOff = useFileStorageOff();
  if (!storageOff) return null;
  return <InfoBanner variant="warn" text={t("fileStorage.unavailable")} className={className} />;
}
