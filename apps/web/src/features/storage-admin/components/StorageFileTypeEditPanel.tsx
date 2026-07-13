import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, SidePanel, FormError, FileText, Check, X } from "@tapizlabs/ui";
import { adminInputClass as inputClass, Field } from "../../admin";
import type { StorageFileTypePolicyDto } from "../models/storageAdminModels";

interface Props {
  policy: StorageFileTypePolicyDto | { scopePrefix: string } | null;
  isSaving: boolean;
  isError: boolean;
  onClose: () => void;
  onSave: (scope: string, allowedExt: string[], allowedMime: string[]) => void;
}

function toCsv(values: string[] | undefined): string {
  return (values ?? []).join(", ");
}

function fromCsv(value: string): string[] {
  return value
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
}

export function StorageFileTypeEditPanel({ policy, isSaving, isError, onClose, onSave }: Props) {
  const { t } = useTranslation("storageAdmin");
  const isNew = policy?.scopePrefix === "__new__";
  const initial = policy && "allowedExt" in policy ? (policy as StorageFileTypePolicyDto) : undefined;
  const [extCsv, setExtCsv] = useState(() => toCsv(initial?.allowedExt));
  const [mimeCsv, setMimeCsv] = useState(() => toCsv(initial?.allowedMime));
  const [scope, setScope] = useState(() => (isNew ? "" : policy?.scopePrefix ?? ""));

  if (!policy) return null;

  const isGlobal = !isNew && (policy.scopePrefix === "" || policy.scopePrefix === "global");
  const canSave = fromCsv(extCsv).length > 0 && (isGlobal || scope.trim() !== "");

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={isGlobal ? t("fileTypes.editGlobalTitle") : t("fileTypes.editOverrideTitle")}
      subtitle={isGlobal ? t("fileTypes.globalLabel") : isNew ? undefined : policy.scopePrefix}
      icon={<FileText size={18} />}
      closeLabel={t("shared.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Check size={14} />}
            loading={isSaving}
            disabled={!canSave}
            onClick={() => onSave(isGlobal ? "global" : scope.trim(), fromCsv(extCsv), fromCsv(mimeCsv))}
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
        {!isGlobal && (
          <Field label={t("fileTypes.form.scope")}>
            <input
              className={inputClass}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              placeholder={t("fileTypes.form.scopePlaceholder")}
            />
          </Field>
        )}
        <Field label={t("fileTypes.form.extensions")}>
          <input
            className={inputClass}
            value={extCsv}
            onChange={(e) => setExtCsv(e.target.value)}
            placeholder={t("fileTypes.form.extensionsPlaceholder")}
          />
        </Field>
        <Field label={t("fileTypes.form.mimeTypes")}>
          <input
            className={inputClass}
            value={mimeCsv}
            onChange={(e) => setMimeCsv(e.target.value)}
            placeholder={t("fileTypes.form.mimeTypesPlaceholder")}
          />
        </Field>
        {isError && <FormError message={t("fileTypes.toastSaveError")} />}
      </div>
    </SidePanel>
  );
}
