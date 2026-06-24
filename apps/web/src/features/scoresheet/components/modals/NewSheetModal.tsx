import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { currentAcademicYear } from "../../../../utils/scoreSheet";
import { X, Plus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";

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
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("modal.title")}
      subtitle={t("modal.subtitle")}
      icon={<Plus size={18} className="text-primary-300" />}
      closeLabel={t("common.cancel")}
      footer={
        <div className="flex gap-2">
          <Button variant="primary" fullWidth disabled={!name.trim() || !year.trim()} onClick={handleCreate} icon={<Plus size={14} />}>
            {t("modal.create")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
            {t("common.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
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
    </SidePanel>
  );
}

