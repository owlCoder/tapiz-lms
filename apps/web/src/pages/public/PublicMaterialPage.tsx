import { useParams } from "react-router-dom";
import { Button, Clock, Download, FileText, Folder, WarningTriangle } from "@stative/ui";
import { PublicNotice } from "../../shared/components/ui/PublicNotice";
import { PublicPageShell } from "../../shared/components/ui/PublicPageShell";
import { useNamespace } from "../../i18n/useNamespace";
import { FileStorageNotice } from "../../shared/components/shared/FileStorageNotice";
import { useFileStorageOff } from "../../shared/hooks/useFileStorageOff";
import { usePublicMaterialViewManager } from "../../features/materials";
import styles from "./PublicMaterialPage.module.css";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PublicMaterialPage() {
  const { t } = useNamespace("misc");
  const { token } = useParams<{ token: string }>();
  const { material, status, downloadState, downloadAttachment } = usePublicMaterialViewManager({ token });
  const storageOff = useFileStorageOff();

  return (
    <PublicPageShell>
      <main className={styles.main}>
        {status === "loading" && (
          <div className={styles.message}>{t("publicMaterial.loading")}</div>
        )}

        {status === "expired" && (
          <PublicNotice icon={<Clock size={26} />} tone="warning" title={t("publicMaterial.linkExpiredTitle")} message={t("publicMaterial.linkExpiredMsg")} />
        )}

        {status === "notfound" && (
          <PublicNotice icon={<WarningTriangle size={26} />} tone="error" title={t("publicMaterial.linkNotFoundTitle")} message={t("publicMaterial.linkNotFoundMsg")} />
        )}

        {status === "ok" && material && (
          <div className={styles.content}>
            {material.folder && (
              <div className={styles.folder}>
                <Folder size={12} />
                {material.folder}
              </div>
            )}
            <h1 className={styles.title}>{material.title}</h1>
            {material.description && (
              <p className={styles.description}>{material.description}</p>
            )}

            <FileStorageNotice />

            {material.attachments.length > 0 ? (
              <div className={styles.attachments}>
                <h2 className={styles.attachmentsTitle}>{t("publicMaterial.filesCount", { count: material.attachments.length })}</h2>
                <div className={styles.attachmentList}>
                  {material.attachments.map(att => {
                    const state = downloadState[att.id] ?? "idle";
                    return (
                      <div key={att.id} className={styles.attachment}>
                        <span className={styles.fileIcon} aria-hidden="true">
                          <FileText size={16} />
                        </span>
                        <div className={styles.attachmentInfo}>
                          <span className={styles.fileName}>{att.fileName}</span>
                          {state === "missing" ? (
                            <span className={styles.fileMissing}>{t("publicMaterial.fileMissing")}</span>
                          ) : state === "error" ? (
                            <span className={styles.fileMissing}>{t("publicMaterial.downloadError")}</span>
                          ) : (
                            <span className={styles.fileSize}>{formatBytes(att.size)}</span>
                          )}
                        </div>
                        {att.downloadUrl && state !== "missing" ? (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            icon={<Download size={14} />}
                            disabled={storageOff || state === "downloading"}
                            onClick={() => downloadAttachment(att.id, att.fileName)}
                          >
                            {t("publicMaterial.download")}
                          </Button>
                        ) : (
                          <span className={styles.noUrl}>{t("publicMaterial.unavailable")}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className={styles.noAttachments}>{t("publicMaterial.noAttachments")}</p>
            )}
          </div>
        )}
      </main>
    </PublicPageShell>
  );
}
