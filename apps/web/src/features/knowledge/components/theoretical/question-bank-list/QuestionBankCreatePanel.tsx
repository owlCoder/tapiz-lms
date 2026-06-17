import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface Props {
  newName: string;
  creating: boolean;
  onNameChange: (nextValue: string) => void;
  onCreate: () => void;
}

/** Inline create card (sits left of the import section in a 2-col grid). */
export function QuestionBankCreatePanel({ newName, creating, onNameChange, onCreate }: Props) {
  const { t } = useTranslation("knowledge");
  const canCreate = Boolean(newName.trim());

  return (
    <div className="flex flex-col gap-3 border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <div className="mb-1 flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary-300/15 bg-primary-300/8">
          <Icon.Book size={14} className="text-primary-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-txt-1">{t("banks.formTitle")}</p>
          <p className="text-xs text-txt-4">{t("banks.createHint")}</p>
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">{t("banks.nameLabel")}</label>
        <input
          value={newName}
          onChange={(event) => onNameChange(event.target.value)}
          className="w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
          placeholder={t("banks.namePlaceholder")}
          onKeyDown={(event) => {
            if (event.key === "Enter" && canCreate) onCreate();
          }}
        />
      </div>
      <Button className="self-start" size="sm" icon={<Icon.Plus size={14} />} disabled={!canCreate} loading={creating} onClick={onCreate}>
        {t("banks.create")}
      </Button>
    </div>
  );
}
