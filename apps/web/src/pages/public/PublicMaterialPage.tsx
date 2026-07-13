import { Link, useParams } from "react-router-dom";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { useNamespace } from "../../i18n/useNamespace";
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

  return (
    <div className={styles.page}>
      <div aria-hidden="true" className={styles.glow} />
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          <EcosystemLogoMark variant="lms" size={22} tone="mono" />
          <span className={styles.logoText}>Tapiz LMS</span>
        </Link>
      </header>

      <main className={styles.main}>
        {status === "loading" && (
          <div className={styles.message}>{t("publicMaterial.loading")}</div>
        )}

        {status === "expired" && (
          <div className={styles.errorCard}>
            <h2 className={styles.errorTitle}>{t("publicMaterial.linkExpiredTitle")}</h2>
            <p className={styles.errorMsg}>{t("publicMaterial.linkExpiredMsg")}</p>
          </div>
        )}

        {status === "notfound" && (
          <div className={styles.errorCard}>
            <h2 className={styles.errorTitle}>{t("publicMaterial.linkNotFoundTitle")}</h2>
            <p className={styles.errorMsg}>{t("publicMaterial.linkNotFoundMsg")}</p>
          </div>
        )}

        {status === "ok" && material && (
          <div className={styles.content}>
            {material.folder && (
              <div className={styles.folder}>{material.folder}</div>
            )}
            <h1 className={styles.title}>{material.title}</h1>
            {material.description && (
              <p className={styles.description}>{material.description}</p>
            )}

            {material.attachments.length > 0 ? (
              <div className={styles.attachments}>
                <h2 className={styles.attachmentsTitle}>{t("publicMaterial.filesCount", { count: material.attachments.length })}</h2>
                <div className={styles.attachmentList}>
                  {material.attachments.map(att => {
                    const state = downloadState[att.id] ?? "idle";
                    return (
                      <div key={att.id} className={styles.attachment}>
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
                          <button
                            type="button"
                            className={styles.downloadBtn}
                            disabled={state === "downloading"}
                            onClick={() => downloadAttachment(att.id, att.fileName)}
                          >
                            {t("publicMaterial.download")}
                          </button>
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
    </div>
  );
}
