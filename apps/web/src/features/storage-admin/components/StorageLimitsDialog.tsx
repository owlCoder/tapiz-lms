import { useState } from "react";
import { Input, Server } from "@stative/ui";
import { useTranslation } from "react-i18next";
import type { SetStorageLimitsPayload } from "@stative/sdk/contracts";
import { FormDialog } from "../../../shared/components/ui/FormDialog";
import { bytesToGb, gbToBytes, type StorageUsageDto } from "../models/storageAdminModels";

interface StorageLimitsDialogProps {
  usage: StorageUsageDto;
  saving: boolean;
  failed: boolean;
  onClose: () => void;
  onSave: (payload: SetStorageLimitsPayload) => void;
}

/** A whole number of bytes or operations from 1 up to `maximum`, else `null`. */
function within(value: number | null, maximum: number): number | null {
  const rounded = value === null ? 0 : Math.round(value);
  return rounded >= 1 && rounded <= maximum ? rounded : null;
}

/**
 * Mounted only once usage has loaded. Limits can be lowered and put back, never raised above the
 * free plan or cleared; the API refuses the same.
 */
export function StorageLimitsDialog({ usage, saving, failed, onClose, onSave }: StorageLimitsDialogProps) {
  const { t } = useTranslation("storageAdmin");
  const { maximums } = usage;
  const [storageGb, setStorageGb] = useState(() => bytesToGb(usage.storage.limit));
  const [classA, setClassA] = useState(() => String(usage.classAOps.limit));
  const [classB, setClassB] = useState(() => String(usage.classBOps.limit));
  const [threshold, setThreshold] = useState(() => String(usage.softThresholdPct));
  const next = {
    storageBytesLimit: within(gbToBytes(storageGb), maximums.storageBytesLimit),
    classAOpsLimit: within(Number(classA), maximums.classAOpsLimit),
    classBOpsLimit: within(Number(classB), maximums.classBOpsLimit),
    softThresholdPct: within(Number(threshold), maximums.softThresholdPct),
  };
  const { storageBytesLimit, classAOpsLimit, classBOpsLimit, softThresholdPct } = next;
  const valid = storageBytesLimit !== null && classAOpsLimit !== null && classBOpsLimit !== null && softThresholdPct !== null;
  const range = t("provider.form.outOfRange", {
    storage: bytesToGb(maximums.storageBytesLimit),
    classA: maximums.classAOpsLimit.toLocaleString(),
    classB: maximums.classBOpsLimit.toLocaleString(),
    pct: maximums.softThresholdPct,
  });
  const label = "block text-xs font-semibold text-txt-2";
  const fields = [
    { key: "storageGb", value: storageGb, onChange: setStorageGb, placeholder: t("provider.form.storageGbPlaceholder"), step: "0.1", max: maximums.storageBytesLimit / 1024 ** 3 },
    { key: "classAOpsLimit", value: classA, onChange: setClassA, placeholder: t("provider.form.classAOpsLimitPlaceholder"), step: "1", max: maximums.classAOpsLimit },
    { key: "classBOpsLimit", value: classB, onChange: setClassB, placeholder: t("provider.form.classBOpsLimitPlaceholder"), step: "1", max: maximums.classBOpsLimit },
  ];

  return (
    <FormDialog
      title={t("provider.editTitle")}
      icon={<Server size={18} />}
      saveLabel={t("shared.save")}
      cancelLabel={t("shared.cancel")}
      saving={saving}
      disabled={!valid}
      error={!valid ? range : failed ? t("provider.toastSaveError") : null}
      onSubmit={() => {
        if (valid) onSave({ storageBytesLimit, classAOpsLimit, classBOpsLimit, softThresholdPct });
      }}
      onClose={onClose}
    >
      {fields.map((field) => (
        <label key={field.key} className={label}>
          {t(`provider.form.${field.key}`)}
          <Input className="mt-1.5" type="number" min={0} max={field.max} step={field.step} value={field.value} placeholder={field.placeholder} onChange={(e) => field.onChange(e.target.value)} />
        </label>
      ))}
      <label className={label}>
        {t("provider.form.softThreshold")}
        <Input className="mt-1.5" type="number" min={1} max={maximums.softThresholdPct} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        <span className="mt-1 block font-normal text-txt-3">{t("provider.form.softThresholdHint", { pct: maximums.softThresholdPct })}</span>
      </label>
    </FormDialog>
  );
}
