import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { currentAcademicYear } from "../../../../utils/scoreSheet";
import { BaseModal, Button, Plus, X } from "@tapizlabs/ui";

export function NewSheetModal({ isOpen, onClose, onCreate }: {
  isOpen: boolean; onClose: () => void; onCreate: (name: string, year: string) => void;
}) {
  const { t } = useNamespace('scoresheet');
  const [name, setName] = useState("");
  const [year, setYear] = useState(currentAcademicYear());
  // Reset form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) { setName(""); setYear(currentAcademicYear()); }
  }

  const handleCreate = () => {
    if (name.trim() && year.trim()) onCreate(name.trim(), year.trim());
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={t("modal.title")}
      icon={<Plus size={18} />}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} icon={<X size={15} />}>{t("common.cancel")}</Button>
          <Button disabled={!name.trim() || !year.trim()} onClick={handleCreate} icon={<Plus size={15} />}>{t("modal.create")}</Button>
        </>
      )}
    >
      <div className="space-y-4 text-left">
        <div>
          <label className="block text-xs font-medium text-txt-2 mb-1">{t("modal.nameLabel")}</label>
          <input className="input-field" placeholder={t("modal.namePlaceholder")} value={name}
            onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleCreate()} />
        </div>
        <div>
          <label className="block text-xs font-medium text-txt-2 mb-1">{t("modal.yearLabel")}</label>
          <input className="input-field" placeholder={t("modal.yearPlaceholder")} value={year}
            onChange={(e) => setYear(e.target.value)} />
        </div>
      </div>
    </BaseModal>
  );
}

