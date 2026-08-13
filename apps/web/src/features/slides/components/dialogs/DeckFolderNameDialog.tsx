import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

export interface DeckFolderNameDialogState {
  /* `rename-deck` reuses this prompt rather than adding a second near-identical
     dialog: only the copy differs, the input and submit behaviour are the same. */
  mode: "create" | "rename" | "rename-deck";
  initialValue: string;
}

interface Props {
  state: DeckFolderNameDialogState | null;
  busy?: boolean;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

/** Create/rename prompt for a deck folder. */
export function DeckFolderNameDialog({ state, busy = false, onCancel, onSubmit }: Props) {
  const { t } = useTranslation("slides");
  const [value, setValue] = useState("");
  // Render-phase reset (React's "adjusting state when a prop changes" pattern): each time the
  // dialog opens with a new state object, seed the input instead of syncing it in an effect.
  const [prevState, setPrevState] = useState<DeckFolderNameDialogState | null>(null);
  if (state !== prevState) {
    setPrevState(state);
    setValue(state?.initialValue ?? "");
  }

  if (!state) return null;

  const creating = state.mode === "create";
  const renamingDeck = state.mode === "rename-deck";
  const trimmed = value.trim();

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      title={creating ? t("folders.createTitle")
        : renamingDeck ? t("list.renameTitle") : t("folders.renameTitle")}
      subtitle={creating ? t("folders.createDescription")
        : renamingDeck ? t("list.renameDescription") : t("folders.renameDescription")}
      icon={creating ? <Icon.FolderPlus size={18} /> : <Icon.Edit size={18} />}
    >
      <form
        className="flex flex-col gap-4 p-1"
        onSubmit={(event) => {
          event.preventDefault();
          if (!trimmed) return;
          onSubmit(trimmed);
        }}
      >
        <label className="text-xs font-medium text-txt-3" htmlFor="deck-folder-name">
          {renamingDeck ? t("list.nameLabel") : t("folders.nameLabel")}
        </label>
        <Input
          id="deck-folder-name"
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={renamingDeck ? t("list.namePlaceholder") : t("folders.namePlaceholder")}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" icon={<Icon.X size={14} />} onClick={onCancel}>
            {t("folders.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            icon={creating ? <Icon.Plus size={14} /> : <Icon.Check size={14} />}
            loading={busy}
            disabled={!trimmed}
          >
            {creating ? t("folders.createAction") : t("folders.save")}
          </Button>
        </div>
      </form>
    </BaseModal>
  );
}
