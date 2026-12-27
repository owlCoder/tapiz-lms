import { useEffect, useState } from "react";
import { materialService } from "@tapizlabs/sdk/materials";
import { BaseModal, Button, ConfirmDialog, Copy, ExternalLink, StatusBadge, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../../shared/hooks/useToast";
import { dateLocale } from "../../../utils/date";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

interface Props {
  materialId: number;
  onClose: () => void;
}

export function MaterialPublicLinkDialog({ materialId, onClose }: Props) {
  const { t } = useNamespace("subjects");
  // Revoking kills the URL for good: regenerating mints a different token, so every link already
  // shared with students stops working. Worth confirming before it happens.
  const [confirmRevoke, setConfirmRevoke] = useState(false);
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
      .then((r) => {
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
    setConfirmRevoke(false);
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

  const handleCopy = async () => {
    if (!publicUrl) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(publicUrl);
      } else {
        const input = document.createElement("input");
        input.value = publicUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      showToast(t("materials.publicLink.toastCopied"), true);
    } catch {
      showToast(t("materials.publicLink.toastCreateError"), false);
    }
  };

  return (
    <>
      <BaseModal
        isOpen
        onClose={onClose}
        size="md"
        icon={<ExternalLink size={18} />}
        title={t("materials.publicLink.title")}
        xShown
        footer={loading ? undefined : (
          <>
            {token && (
              <Button variant="outline-danger" icon={<Trash size={15} />} onClick={() => setConfirmRevoke(true)} disabled={saving}>
                {t("materials.publicLink.revoke")}
              </Button>
            )}
            <Button variant="primary" icon={<ExternalLink size={15} />} loading={saving} onClick={handleGenerate}>
              {token ? t("materials.publicLink.regenerate") : t("materials.publicLink.generate")}
            </Button>
          </>
        )}
      >
        {loading ? (
          <PageLoadingState size="compact" />
        ) : (
          <div className="space-y-4 text-left">
            {token && (
              <div className="space-y-2">
                <StatusBadge
                  variant={isExpired ? "warning" : "success"}
                  label={isExpired
                    ? t("materials.publicLink.statusExpired")
                    : expiresAt
                      ? t("materials.publicLink.statusActive", { date: new Date(expiresAt).toLocaleDateString(dateLocale()) })
                      : t("materials.publicLink.statusUnlimited")}
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input className="input-field min-w-0 flex-1" aria-label={t("materials.publicLink.title")} value={publicUrl ?? ""} readOnly onClick={(e) => e.currentTarget.select()} />
                  <Button variant="secondary" icon={<Copy size={15} />} onClick={handleCopy}>{t("materials.publicLink.copy")}</Button>
                </div>
              </div>
            )}
            <label className="block">
              <span className="label">{t("materials.publicLink.expiryLabel")}</span>
              <DateTimeField mode="date" value={expiresInput} onChange={setExpiresInput} min={new Date().toISOString().slice(0, 10)} />
            </label>
          </div>
        )}
      </BaseModal>

      {confirmRevoke && (
        <ConfirmDialog
          title={t("materials.publicLink.revokeConfirmTitle")}
          description={t("materials.publicLink.revokeConfirmDescription")}
          confirmLabel={t("materials.publicLink.revoke")}
          danger
          icon={<Trash size={16} />}
          onConfirm={handleRevoke}
          onCancel={() => setConfirmRevoke(false)}
        />
      )}
    </>
  );
}
