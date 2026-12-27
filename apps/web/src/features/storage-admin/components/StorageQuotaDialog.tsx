import { useState } from "react";
import { HardDrive, Input } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { FormDialog } from "../../../shared/components/ui/FormDialog";
import { bytesToGb, gbToBytes, type StorageQuotaDto } from "../models/storageAdminModels";

interface StorageQuotaDialogProps {
  quota: StorageQuotaDto | { scope: string };
  saving: boolean;
  failed: boolean;
  onClose: () => void;
  onSave: (scope: string, limitGb: string, softThresholdPct: string) => void;
}

export function StorageQuotaDialog({ quota, saving, failed, onClose, onSave }: StorageQuotaDialogProps) {
  const { t } = useTranslation("storageAdmin");
  const existing = "limitBytes" in quota ? quota : null;
  const [scope, setScope] = useState(quota.scope);
  const [limitGb, setLimitGb] = useState(() => (existing ? bytesToGb(existing.limitBytes) : ""));
  const [softThresholdPct, setSoftThresholdPct] = useState(() => String(existing?.softThresholdPct ?? 80));
  const isNew = quota.scope === "";
  const label = "block text-xs font-semibold text-txt-2";

  return (
    <FormDialog
      title={t("quotas.editTitle")}
      subtitle={isNew ? undefined : quota.scope}
      icon={<HardDrive size={18} />}
      saveLabel={t("shared.save")}
      cancelLabel={t("shared.cancel")}
      saving={saving}
      disabled={gbToBytes(limitGb) == null || !scope.trim()}
      error={failed ? t("quotas.toastSaveError") : null}
      onSubmit={() => onSave(scope.trim(), limitGb, softThresholdPct)}
      onClose={onClose}
    >
      {isNew && (
        <label className={label}>
          {t("fileTypes.form.scope")}
          <Input className="mt-1.5" value={scope} onChange={(e) => setScope(e.target.value)} placeholder={t("fileTypes.form.scopePlaceholder")} />
        </label>
      )}
      <label className={label}>
        {t("quotas.form.limitGb")}
        <Input className="mt-1.5" type="number" min={0} step="0.1" value={limitGb} onChange={(e) => setLimitGb(e.target.value)} placeholder={t("quotas.form.limitGbPlaceholder")} />
      </label>
      <label className={label}>
        {t("quotas.form.softThreshold")}
        <Input className="mt-1.5" type="number" min={1} max={100} value={softThresholdPct} onChange={(e) => setSoftThresholdPct(e.target.value)} />
      </label>
    </FormDialog>
  );
}
