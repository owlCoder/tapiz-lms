import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, SidePanel, FormError, HardDrive, Check, X } from "@tapizlabs/ui";
import { adminInputClass as inputClass, Field, useDepartmentQuota } from "../../../admin";

interface Props {
  departmentId: number | null;
  departmentName: string;
  onClose: () => void;
  onSaved: () => void;
}

const BYTES_PER_GB = 1024 * 1024 * 1024;

function bytesToGb(bytes: number | null): string {
  return bytes == null ? "" : (bytes / BYTES_PER_GB).toString();
}

function gbToBytes(gb: string): number | null {
  const n = Number(gb);
  if (!gb.trim() || Number.isNaN(n) || n <= 0) return null;
  return Math.round(n * BYTES_PER_GB);
}

interface FormProps {
  departmentName: string;
  onClose: () => void;
  initialMaxStorageBytes: number | null;
  isSaving: boolean;
  onSave: (maxStorageBytes: number | null, onError: (message: string) => void) => void;
}

/** Keyed by departmentId from the parent so its local form state re-derives fresh values per fetch, instead of syncing via effect. */
function FMDepartmentQuotaForm({
  departmentName, onClose, initialMaxStorageBytes, isSaving, onSave,
}: FormProps) {
  const { t } = useTranslation("admin");
  const [maxStorageGb, setMaxStorageGb] = useState(() => bytesToGb(initialMaxStorageBytes));
  const [saveError, setSaveError] = useState<string | null>(null);

  const save = () => {
    setSaveError(null);
    onSave(gbToBytes(maxStorageGb), setSaveError);
  };

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("fm.departments.quota.title")}
      subtitle={t("fm.departments.quota.subtitle", { name: departmentName })}
      icon={<HardDrive size={18} />}
      closeLabel={t("fm.departments.quota.cancel")}
      footer={
        <div className="flex gap-2">
          <Button fullWidth icon={<Check size={14} />} loading={isSaving} onClick={save}>
            {t("fm.departments.quota.save")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onClose}>
            {t("fm.departments.quota.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label={t("fm.departments.quota.maxStorageGb")}>
          <input
            type="number"
            min={0}
            step="0.1"
            className={inputClass}
            value={maxStorageGb}
            onChange={(e) => setMaxStorageGb(e.target.value)}
            placeholder={t("fm.departments.quota.maxStorageGbPlaceholder")}
          />
        </Field>
        <FormError message={saveError} />
      </div>
    </SidePanel>
  );
}

export function FMDepartmentQuotaPanel({ departmentId, departmentName, onClose, onSaved }: Props) {
  const { t } = useTranslation("admin");
  const quota = useDepartmentQuota(departmentId);

  if (departmentId == null || !quota.data) return null;

  const save = (maxStorageBytes: number | null, onError: (message: string) => void) => {
    quota.upsert.mutate(
      { maxStorageBytes },
      {
        onSuccess: onSaved,
        onError: () => onError(t("fm.departments.quota.toastError")),
      },
    );
  };

  return (
    <FMDepartmentQuotaForm
      key={departmentId}
      departmentName={departmentName}
      onClose={onClose}
      initialMaxStorageBytes={quota.data.maxStorageBytes}
      isSaving={quota.upsert.isPending}
      onSave={save}
    />
  );
}
