import { useState } from "react";
import { Input, Server } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { SetStorageProviderLimitPayload } from "@tapizlabs/sdk/contracts";
import { FormDialog } from "../../../shared/components/ui/FormDialog";
import { bytesToGb, gbToBytes, type StorageProviderUsageDto } from "../models/storageAdminModels";

interface StorageProviderLimitDialogProps {
  providerId: string;
  usage: StorageProviderUsageDto;
  saving: boolean;
  failed: boolean;
  onClose: () => void;
  onSave: (payload: SetStorageProviderLimitPayload) => void;
}

const DEFAULT_SOFT_THRESHOLD_PCT = 90;

function opsLimit(raw: string): number | null {
  const value = Number(raw);
  return raw.trim() && value > 0 ? Math.round(value) : null;
}

/** Mounted only once usage has loaded: an empty form saved would clear the limits. */
export function StorageProviderLimitDialog({ providerId, usage, saving, failed, onClose, onSave }: StorageProviderLimitDialogProps) {
  const { t } = useTranslation("storageAdmin");
  const [storageGb, setStorageGb] = useState(() => bytesToGb(usage.storage.limitBytes));
  const [classA, setClassA] = useState(() => String(usage.classAOps.limit ?? ""));
  const [classB, setClassB] = useState(() => String(usage.classBOps.limit ?? ""));
  const [threshold, setThreshold] = useState(() => String(usage.softThresholdPct ?? DEFAULT_SOFT_THRESHOLD_PCT));
  const label = "block text-xs font-semibold text-txt-2";
  const fields = [
    { key: "storageGb", value: storageGb, onChange: setStorageGb, placeholder: t("provider.form.storageGbPlaceholder"), step: "0.1" },
    { key: "classAOpsLimit", value: classA, onChange: setClassA, placeholder: t("provider.form.classAOpsLimitPlaceholder"), step: "1" },
    { key: "classBOpsLimit", value: classB, onChange: setClassB, placeholder: t("provider.form.classBOpsLimitPlaceholder"), step: "1" },
  ];

  return (
    <FormDialog
      title={t("provider.editTitle")}
      subtitle={providerId}
      icon={<Server size={18} />}
      saveLabel={t("shared.save")}
      cancelLabel={t("shared.cancel")}
      saving={saving}
      error={failed ? t("provider.toastSaveError") : null}
      onSubmit={() =>
        onSave({
          storageBytesLimit: gbToBytes(storageGb),
          classAOpsLimit: opsLimit(classA),
          classBOpsLimit: opsLimit(classB),
          softThresholdPct: Number(threshold) || DEFAULT_SOFT_THRESHOLD_PCT,
        })
      }
      onClose={onClose}
    >
      {fields.map((field) => (
        <label key={field.key} className={label}>
          {t(`provider.form.${field.key}`)}
          <Input className="mt-1.5" type="number" min={0} step={field.step} value={field.value} placeholder={field.placeholder} onChange={(e) => field.onChange(e.target.value)} />
        </label>
      ))}
      <label className={label}>
        {t("provider.form.softThreshold")}
        <Input className="mt-1.5" type="number" min={1} max={100} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        <span className="mt-1 block font-normal text-txt-3">{t("provider.form.softThresholdHint")}</span>
      </label>
    </FormDialog>
  );
}
