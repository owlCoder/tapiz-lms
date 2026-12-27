import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button } from "@tapizlabs/ui";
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

  const submit = () => {
    if (trimmed) onSubmit(trimmed);
  };

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      size="sm"
      title={creating ? t("folders.createTitle")
        : renamingDeck ? t("list.renameTitle") : t("folders.renameTitle")}
      subtitle={creating ? t("folders.createDescription")
        : renamingDeck ? t("list.renameDescription") : t("folders.renameDescription")}
      icon={creating ? <Icon.FolderPlus size={18} /> : <Icon.Edit size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<Icon.X size={15} />} onClick={onCancel}>{t("folders.cancel")}</Button>
          <Button variant="primary" icon={creating ? <Icon.Plus size={15} /> : <Icon.Check size={15} />} loading={busy} disabled={!trimmed} onClick={submit}>
            {creating ? t("folders.createAction") : t("folders.save")}
          </Button>
        </>
      )}
    >
      <form
        className="text-left"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="block">
          <span className="label">{renamingDeck ? t("list.nameLabel") : t("folders.nameLabel")}</span>
          <input
            autoFocus
            className="input-field"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={renamingDeck ? t("list.namePlaceholder") : t("folders.namePlaceholder")}
          />
        </label>
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </BaseModal>
  );
}
