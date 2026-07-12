import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { materialService } from "../../features/materials";
import { env } from "../../lib/env";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { useNamespace } from "../../i18n/useNamespace";
import styles from "./PublicMaterialPage.module.css";

interface Attachment {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  downloadUrl: string | null;
}

interface PublicMaterial {
  id: number;
  title: string;
  description: string;
  folder: string;
  attachments: Attachment[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PublicMaterialPage() {
  const { t } = useNamespace("misc");
  const { token } = useParams<{ token: string }>();
  const [material, setMaterial] = useState<PublicMaterial | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "expired" | "notfound">("loading");

  useEffect(() => {
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("notfound");
      return;
    }
    materialService.getPublicMaterial(token)
      .then(r => { setMaterial(r.data); setStatus("ok"); })
      .catch(err => {
        setStatus(err?.response?.status === 410 ? "expired" : "notfound");
      });
  }, [token]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          <EcosystemLogoMark variant="lms" size={22} />
          <span className={styles.logoText}>Tapiz LMS</span>
        </Link>
      </header>

      <main className={styles.main}>
        {status === "loading" && (
          <div className={styles.message}>{t("publicMaterial.loading")}</div>
        )}

        {status === "expired" && (
          <div className={styles.error}>
            <h2 className={styles.errorTitle}>{t("publicMaterial.linkExpiredTitle")}</h2>
            <p className={styles.errorMsg}>{t("publicMaterial.linkExpiredMsg")}</p>
          </div>
        )}

        {status === "notfound" && (
          <div className={styles.error}>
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
                  {material.attachments.map(att => (
                    <div key={att.id} className={styles.attachment}>
                      <div className={styles.attachmentInfo}>
                        <span className={styles.fileName}>{att.fileName}</span>
                        <span className={styles.fileSize}>{formatBytes(att.size)}</span>
                      </div>
                      {att.downloadUrl ? (
                        <a
                          href={`${env.restApiUrl}/public/materials/${token}/attachments/${att.id}/download`}
                          className={styles.downloadBtn}
                        >
                          {t("publicMaterial.download")}
                        </a>
                      ) : (
                        <span className={styles.noUrl}>{t("publicMaterial.unavailable")}</span>
                      )}
                    </div>
                  ))}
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

