import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { materialService } from "@tapizlabs/sdk/materials";
import { useToast } from "../../../shared/hooks/useToast";
import { SidePanel } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface Props {
  materialId: number;
  /** Controls the SidePanel open/close (drives the slide animation). Defaults to true. */
  isOpen?: boolean;
  onClose: () => void;
}

export function MaterialPublicLinkDialog({ materialId, isOpen = true, onClose }: Props) {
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
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("materials.publicLink.title")}
      icon={<Icon.ExternalLink size={18} className="text-primary-300" />}
      closeLabel={t("materials.publicLink.close")}
      footer={
        loading ? undefined : (
          <div className="flex gap-2">
            <Button
              fullWidth
              icon={<Icon.ExternalLink size={14} />}
              loading={saving}
              onClick={handleGenerate}
            >
              {token ? t("materials.publicLink.regenerate") : t("materials.publicLink.generate")}
            </Button>
            {token && (
              <Button variant="outline-danger" fullWidth icon={<Icon.Trash size={14} />} onClick={handleRevoke} disabled={saving}>
                {t("materials.publicLink.revoke")}
              </Button>
            )}
          </div>
        )
      }
    >
      {loading ? (
        <p className="text-sm py-4 text-center text-txt-4">
          {t("materials.publicLink.loading")}
        </p>
      ) : (
        <div className="space-y-4">
          {token && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="flex-1 min-w-0 px-3 py-2 text-xs outline-none bg-ink-400 border border-border-hi text-txt-2 font-mono"
                value={publicUrl ?? ""}
                readOnly
                onClick={e => (e.target as HTMLInputElement).select()}
              />
              <Button size="sm" variant="secondary" icon={<Icon.Copy size={13} />} onClick={handleCopy} className="w-full sm:w-auto">
                {t("materials.publicLink.copy")}
              </Button>
            </div>
          )}

          {token && (
            <p className="text-sm">
              {isExpired
                ? <span className="font-semibold text-warn">{t("materials.publicLink.statusExpired")}</span>
                : expiresAt
                ? <span className="font-semibold text-good">{t("materials.publicLink.statusActive", { date: new Date(expiresAt).toLocaleDateString() })}</span>
                : <span className="font-semibold text-good">{t("materials.publicLink.statusUnlimited")}</span>
              }
            </p>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-txt-3">
              {t("materials.publicLink.expiryLabel")}
            </label>
            <input
              type="date"
              className="px-3 py-2 text-sm outline-none bg-ink-400 border border-border-hi text-txt-1"
              value={expiresInput}
              onChange={e => setExpiresInput(e.target.value)}
              min={new Date().toISOString().slice(0, 10)}
            />
          </div>
        </div>
      )}
    </SidePanel>
  );
}

