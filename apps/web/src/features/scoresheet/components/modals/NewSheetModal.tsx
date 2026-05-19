import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { currentAcademicYear } from "../../../../utils/scoreSheet";
import { X, Plus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { BaseModal } from "../../../../shared/components/ui/modals/BaseModal";

export function NewSheetModal({ onClose, onCreate }: {
  onClose: () => void; onCreate: (name: string, year: string) => void;
}) {
  const { t } = useNamespace('scoresheet');
  const [name, setName] = useState("");
  const [year, setYear] = useState(currentAcademicYear());

  const handleCreate = () => {
    if (name.trim() && year.trim()) onCreate(name.trim(), year.trim());
  };

  return (
    <BaseModal isOpen onClose={onClose} title={t("scoresheet.modal.title")} subtitle={t("scoresheet.modal.subtitle")} icon={<Plus size={18} className="text-primary-600" />}>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">{t("scoresheet.modal.nameLabel")}</label>
          <input className="input-field" placeholder={t("scoresheet.modal.namePlaceholder")} value={name}
            onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleCreate()} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">{t("scoresheet.modal.yearLabel")}</label>
          <input className="input-field" placeholder={t("scoresheet.modal.yearPlaceholder")} value={year}
            onChange={(e) => setYear(e.target.value)} />
        </div>
        <div className="flex gap-2 pt-2">
          <Button variant="primary" fullWidth disabled={!name.trim() || !year.trim()} onClick={handleCreate} icon={<Plus size={14} />}>
            {t("scoresheet.modal.create")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}
