import { useState } from "react";
import { FileText, Input } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { FormDialog } from "../../../shared/components/ui/FormDialog";
import type { StorageFileTypePolicyDto } from "../models/storageAdminModels";
import { fromCsv, toCsv } from "./fileTypeCsv";

interface StorageFileTypeDialogProps {
  policy: StorageFileTypePolicyDto | { scopePrefix: string };
  saving: boolean;
  failed: boolean;
  onClose: () => void;
  onSave: (scope: string, allowedExt: string[], allowedMime: string[]) => void;
}

export function StorageFileTypeDialog({ policy, saving, failed, onClose, onSave }: StorageFileTypeDialogProps) {
  const { t } = useTranslation("storageAdmin");
  const isNew = policy.scopePrefix === "__new__";
  const isGlobal = !isNew && (policy.scopePrefix === "" || policy.scopePrefix === "global");
  const existing = "allowedExt" in policy ? policy : null;
  const [extCsv, setExtCsv] = useState(() => toCsv(existing?.allowedExt));
  const [mimeCsv, setMimeCsv] = useState(() => toCsv(existing?.allowedMime));
  const [scope, setScope] = useState(() => (isNew ? "" : policy.scopePrefix));
  const label = "block text-xs font-semibold text-txt-2";

  return (
    <FormDialog
      title={isGlobal ? t("fileTypes.editGlobalTitle") : t("fileTypes.editOverrideTitle")}
      subtitle={isGlobal ? t("fileTypes.globalLabel") : isNew ? undefined : policy.scopePrefix}
      icon={<FileText size={18} />}
      saveLabel={t("shared.save")}
      cancelLabel={t("shared.cancel")}
      saving={saving}
      disabled={fromCsv(extCsv).length === 0 || (!isGlobal && !scope.trim())}
      error={failed ? t("fileTypes.toastSaveError") : null}
      onSubmit={() => onSave(isGlobal ? "global" : scope.trim(), fromCsv(extCsv), fromCsv(mimeCsv))}
      onClose={onClose}
    >
      {!isGlobal && (
        <label className={label}>
          {t("fileTypes.form.scope")}
          <Input className="mt-1.5" value={scope} onChange={(e) => setScope(e.target.value)} placeholder={t("fileTypes.form.scopePlaceholder")} />
        </label>
      )}
      <label className={label}>
        {t("fileTypes.form.extensions")}
        <Input className="mt-1.5" value={extCsv} onChange={(e) => setExtCsv(e.target.value)} placeholder={t("fileTypes.form.extensionsPlaceholder")} />
      </label>
      <label className={label}>
        {t("fileTypes.form.mimeTypes")}
        <Input className="mt-1.5" value={mimeCsv} onChange={(e) => setMimeCsv(e.target.value)} placeholder={t("fileTypes.form.mimeTypesPlaceholder")} />
      </label>
    </FormDialog>
  );
}
