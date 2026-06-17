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
    <div className="flex h-full flex-col gap-4 border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-300/8 ring-1 ring-inset ring-primary-300/15">
          <Icon.Book size={16} className="text-primary-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-txt-1">{t("banks.formTitle")}</p>
          <p className="text-xs text-txt-4">{t("banks.createHint")}</p>
        </div>
      </div>

      <div className="mt-auto">
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-4">{t("banks.nameLabel")}</label>
        <div className="flex items-stretch gap-2">
          <input
            value={newName}
            onChange={(event) => onNameChange(event.target.value)}
            className="h-9 min-w-0 flex-2 border border-border-hi bg-ink-400 px-3 text-sm text-txt-1 outline-none focus:border-primary-300"
            placeholder={t("banks.namePlaceholder")}
            onKeyDown={(event) => {
              if (event.key === "Enter" && canCreate) onCreate();
            }}
          />
          <Button
            className="flex-1 justify-center whitespace-nowrap"
            size="sm"
            icon={<Icon.Plus size={14} />}
            disabled={!canCreate}
            loading={creating}
            onClick={onCreate}
          >
            {t("banks.create")}
          </Button>
        </div>
      </div>
    </div>
  );
}
