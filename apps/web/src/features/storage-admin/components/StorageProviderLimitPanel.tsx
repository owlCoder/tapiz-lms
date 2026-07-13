import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, SidePanel, FormError, Server, Check, X } from "@tapizlabs/ui";
import { adminInputClass as inputClass, Field } from "../../admin";
import type { StorageProviderUsageDto } from "../models/storageAdminModels";
import { bytesToGb, gbToBytes } from "../models/storageAdminModels";

interface Props {
  providerId: string;
  usage: StorageProviderUsageDto | undefined;
  isOpen: boolean;
  isSaving: boolean;
  isError: boolean;
  onClose: () => void;
  onSave: (payload: { storageBytesLimit: number | null; classAOpsLimit: number | null; classBOpsLimit: number | null; softThresholdPct: number }) => void;
}

const DEFAULT_SOFT_THRESHOLD_PCT = 90;

export function StorageProviderLimitPanel({ providerId, usage, isOpen, isSaving, isError, onClose, onSave }: Props) {
  const { t } = useTranslation("storageAdmin");
  const [storageGb, setStorageGb] = useState(() => bytesToGb(usage?.storage.limitBytes));
  const [classAOpsLimit, setClassAOpsLimit] = useState(() => (usage?.classAOps.limit != null ? String(usage.classAOps.limit) : ""));
  const [classBOpsLimit, setClassBOpsLimit] = useState(() => (usage?.classBOps.limit != null ? String(usage.classBOps.limit) : ""));
  const [softThresholdPct, setSoftThresholdPct] = useState(() => String(usage?.softThresholdPct ?? DEFAULT_SOFT_THRESHOLD_PCT));

  if (!isOpen) return null;

  const parsedOpsLimit = (raw: string): number | null => {
    const n = Number(raw);
    return raw.trim() && !Number.isNaN(n) && n > 0 ? Math.round(n) : null;
  };

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("provider.editTitle")}
      subtitle={providerId}
      icon={<Server size={18} />}
      closeLabel={t("shared.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Check size={14} />}
            loading={isSaving}
            onClick={() =>
              onSave({
                storageBytesLimit: gbToBytes(storageGb),
                classAOpsLimit: parsedOpsLimit(classAOpsLimit),
                classBOpsLimit: parsedOpsLimit(classBOpsLimit),
                softThresholdPct: Number(softThresholdPct) || DEFAULT_SOFT_THRESHOLD_PCT,
              })
            }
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
        <Field label={t("provider.form.storageGb")}>
          <input
            type="number"
            min={0}
            step="0.1"
            className={inputClass}
            value={storageGb}
            onChange={(e) => setStorageGb(e.target.value)}
            placeholder={t("provider.form.storageGbPlaceholder")}
          />
        </Field>
        <Field label={t("provider.form.classAOpsLimit")}>
          <input
            type="number"
            min={0}
            className={inputClass}
            value={classAOpsLimit}
            onChange={(e) => setClassAOpsLimit(e.target.value)}
            placeholder={t("provider.form.classAOpsLimitPlaceholder")}
          />
        </Field>
        <Field label={t("provider.form.classBOpsLimit")}>
          <input
            type="number"
            min={0}
            className={inputClass}
            value={classBOpsLimit}
            onChange={(e) => setClassBOpsLimit(e.target.value)}
            placeholder={t("provider.form.classBOpsLimitPlaceholder")}
          />
        </Field>
        <Field label={t("provider.form.softThreshold")}>
          <input
            type="number"
            min={1}
            max={100}
            className={inputClass}
            value={softThresholdPct}
            onChange={(e) => setSoftThresholdPct(e.target.value)}
          />
          <p className="mt-1 text-[11px] text-txt-4">{t("provider.form.softThresholdHint")}</p>
        </Field>
        {isError && <FormError message={t("provider.toastSaveError")} />}
      </div>
    </SidePanel>
  );
}
