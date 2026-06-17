import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface Props {
  isOpen: boolean;
  newName: string;
  creating: boolean;
  onNameChange: (nextValue: string) => void;
  onCreate: () => void;
  onCancel: () => void;
}

export function QuestionBankCreatePanel({ isOpen, newName, creating, onNameChange, onCreate, onCancel }: Props) {
  const { t } = useTranslation("knowledge");
  const canCreate = Boolean(newName.trim());

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={t("banks.formTitle")}
      icon={<Icon.Book size={18} className="text-primary-300" />}
      closeLabel={t("banks.cancel")}
      footer={
        <div className="flex gap-2">
          <Button fullWidth icon={<Icon.Check size={14} />} disabled={!canCreate} loading={creating} onClick={onCreate}>
            {t("banks.create")}
          </Button>
          <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onCancel}>
            {t("banks.cancel")}
          </Button>
        </div>
      }
    >
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">{t("banks.nameLabel")}</label>
        <input
          autoFocus
          value={newName}
          onChange={(event) => onNameChange(event.target.value)}
          className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          placeholder={t("banks.namePlaceholder")}
          onKeyDown={(event) => {
            if (event.key === "Enter" && canCreate) onCreate();
          }}
        />
      </div>
    </SidePanel>
  );
}

