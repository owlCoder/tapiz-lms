import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { materialService } from "../../features/materials/services/materialService";
import { LogoMark } from "../../shared/components/icons";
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
          <LogoMark size={22} className="bg-primary-900 text-white light-logo" />
          <span className={styles.logoText}>Tapiz LMS</span>
        </Link>
      </header>

      <main className={styles.main}>
        {status === "loading" && (
          <div className={styles.message}>Učitavanje...</div>
        )}

        {status === "expired" && (
          <div className={styles.error}>
            <h2 className={styles.errorTitle}>Link je istekao</h2>
            <p className={styles.errorMsg}>Ovaj javni link za materijal je istekao i više nije dostupan.</p>
          </div>
        )}

        {status === "notfound" && (
          <div className={styles.error}>
            <h2 className={styles.errorTitle}>Link ne postoji</h2>
            <p className={styles.errorMsg}>Javni link koji tražite ne postoji ili je opozvan.</p>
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
                <h2 className={styles.attachmentsTitle}>Fajlovi ({material.attachments.length})</h2>
                <div className={styles.attachmentList}>
                  {material.attachments.map(att => (
                    <div key={att.id} className={styles.attachment}>
                      <div className={styles.attachmentInfo}>
                        <span className={styles.fileName}>{att.fileName}</span>
                        <span className={styles.fileSize}>{formatBytes(att.size)}</span>
                      </div>
                      {att.downloadUrl ? (
                        <a
                          href={att.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.downloadBtn}
                        >
                          Preuzmi
                        </a>
                      ) : (
                        <span className={styles.noUrl}>Nedostupno</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className={styles.noAttachments}>Ovaj materijal nema priloženih fajlova.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
