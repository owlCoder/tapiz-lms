import { useTranslation } from "react-i18next";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../../shared/components/icons";

interface Props {
  newName: string;
  creating: boolean;
  onNameChange: (nextValue: string) => void;
  onCreate: () => void;
  onCancel: () => void;
}

export function QuestionBankCreatePanel({ newName, creating, onNameChange, onCreate, onCancel }: Props) {
  const { t } = useTranslation("knowledge");
  const canCreate = Boolean(newName.trim());

  return (
    <div className="space-y-3 border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-4 animate-fade-in-up">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[rgba(94,231,255,0.15)] bg-[rgba(94,231,255,0.08)]">
          <Icon.Book size={14} className="text-primary-300" />
        </div>
        <p className="text-sm font-semibold text-txt-1">{t("banks.formTitle")}</p>
      </div>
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
      <div className="flex items-center gap-2 border-t border-border pt-1">
        <Button icon={<Icon.Check size={13} />} size="sm" disabled={!canCreate} loading={creating} onClick={onCreate}>
          {t("banks.create")}
        </Button>
        <Button variant="secondary" size="sm" icon={<Icon.X size={13} />} onClick={onCancel}>
          {t("banks.cancel")}
        </Button>
      </div>
    </div>
  );
}
