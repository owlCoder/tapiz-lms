import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { materialService } from "../services/materialService";
import { useToast } from "../../../shared/hooks/useToast";
import styles from "./MaterialPublicLinkDialog.module.css";

interface Props {
  materialId: number;
  onClose: () => void;
}

export function MaterialPublicLinkDialog({ materialId, onClose }: Props) {
  const { t } = useTranslation("subjects");
  const [token, setToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [expiresInput, setExpiresInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const publicUrl = token ? `${window.location.origin}/public/materials/${token}` : null;
  const isExpired = expiresAt ? new Date(expiresAt) < new Date() : false;

  useEffect(() => {
    materialService.getPublicToken(materialId)
      .then(r => {
        if (r.data) {
          setToken(r.data.token);
          setExpiresAt(r.data.expiresAt);
          if (r.data.expiresAt) setExpiresInput(r.data.expiresAt.slice(0, 10));
        }
      })
      .finally(() => setLoading(false));
  }, [materialId]);

  const handleGenerate = async () => {
    setSaving(true);
    try {
      const res = await materialService.createPublicToken(materialId, expiresInput || null);
      setToken(res.data.token);
      setExpiresAt(res.data.expiresAt);
      showToast(t("materials.publicLink.toastCreated"), true);
    } catch {
      showToast(t("materials.publicLink.toastCreateError"), false);
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async () => {
    setSaving(true);
    try {
      await materialService.revokePublicToken(materialId);
      setToken(null);
      setExpiresAt(null);
      setExpiresInput("");
      showToast(t("materials.publicLink.toastRevoked"), true);
    } catch {
      showToast(t("materials.publicLink.toastRevokeError"), false);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    showToast(t("materials.publicLink.toastCopied"), true);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.dialog} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <span className={styles.title}>{t("materials.publicLink.title")}</span>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>

        {loading ? (
          <div className={styles.loading}>{t("materials.publicLink.loading")}</div>
        ) : (
          <div className={styles.body}>
            {token && (
              <div className={styles.linkRow}>
                <input
                  className={styles.linkInput}
                  value={publicUrl ?? ""}
                  readOnly
                  onClick={e => (e.target as HTMLInputElement).select()}
                />
                <button className={styles.copyBtn} onClick={handleCopy}>{t("materials.publicLink.copy")}</button>
              </div>
            )}

            {token && (
              <div className={styles.status}>
                {isExpired
                  ? <span className={styles.statusExpired}>{t("materials.publicLink.statusExpired")}</span>
                  : expiresAt
                  ? <span className={styles.statusActive}>{t("materials.publicLink.statusActive", { date: new Date(expiresAt).toLocaleDateString() })}</span>
                  : <span className={styles.statusActive}>{t("materials.publicLink.statusUnlimited")}</span>
                }
              </div>
            )}

            <div className={styles.expireRow}>
              <label className={styles.label}>{t("materials.publicLink.expiryLabel")}</label>
              <input
                type="date"
                className={styles.dateInput}
                value={expiresInput}
                onChange={e => setExpiresInput(e.target.value)}
                min={new Date().toISOString().slice(0, 10)}
              />
            </div>

            <div className={styles.actions}>
              <button className={styles.generateBtn} onClick={handleGenerate} disabled={saving}>
                {saving ? t("materials.publicLink.saving") : token ? t("materials.publicLink.regenerate") : t("materials.publicLink.generate")}
              </button>
              {token && (
                <button className={styles.revokeBtn} onClick={handleRevoke} disabled={saving}>
                  {t("materials.publicLink.revoke")}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
