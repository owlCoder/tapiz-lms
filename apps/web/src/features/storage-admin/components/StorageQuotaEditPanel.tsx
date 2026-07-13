import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, SidePanel, FormError, HardDrive, Check, X } from "@tapizlabs/ui";
import { adminInputClass as inputClass, Field } from "../../admin";
import { gbToBytes, bytesToGb } from "../models/storageAdminModels";
import type { StorageQuotaDto } from "../models/storageAdminModels";

interface Props {
  quota: StorageQuotaDto | { scope: string } | null;
  isSaving: boolean;
  isError: boolean;
  onClose: () => void;
  onSave: (scope: string, limitGb: string, softThresholdPct: string) => void;
}

export function StorageQuotaEditPanel({ quota, isSaving, isError, onClose, onSave }: Props) {
  const { t } = useTranslation("storageAdmin");
  const isNew = quota?.scope === "";
  const [scope, setScope] = useState(quota?.scope ?? "");
  const [limitGb, setLimitGb] = useState(() => ("limitBytes" in (quota ?? {}) ? bytesToGb((quota as StorageQuotaDto).limitBytes) : ""));
  const [softThresholdPct, setSoftThresholdPct] = useState(() =>
    quota && "softThresholdPct" in quota ? String((quota as StorageQuotaDto).softThresholdPct) : "80",
  );

  if (!quota) return null;

  const limitBytes = gbToBytes(limitGb);
  const canSave = limitBytes != null && (isNew ? scope.trim() !== "" : true);

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("quotas.editTitle")}
      subtitle={isNew ? undefined : quota.scope}
      icon={<HardDrive size={18} />}
      closeLabel={t("shared.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Check size={14} />}
            loading={isSaving}
            disabled={!canSave}
            onClick={() => onSave(isNew ? scope.trim() : quota.scope, limitGb, softThresholdPct)}
          >
            {t("shared.save")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onClose}>
            {t("shared.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {isNew && (
          <Field label={t("fileTypes.form.scope")}>
            <input
              className={inputClass}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder={t("fileTypes.form.scopePlaceholder")}
            />
          </Field>
        )}
        <Field label={t("quotas.form.limitGb")}>
          <input
            type="number"
            min={0}
            step="0.1"
            className={inputClass}
            value={limitGb}
            onChange={(e) => setLimitGb(e.target.value)}
            placeholder={t("quotas.form.limitGbPlaceholder")}
          />
        </Field>
        <Field label={t("quotas.form.softThreshold")}>
          <input
            type="number"
            min={1}
            max={100}
            className={inputClass}
            value={softThresholdPct}
            onChange={(e) => setSoftThresholdPct(e.target.value)}
          />
        </Field>
        {isError && <FormError message={t("quotas.toastSaveError")} />}
      </div>
    </SidePanel>
  );
}
