import type { ReactNode } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, ConfirmDialog, Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

export interface DocumentNameDialogState {
  mode: "create-document" | "create-folder" | "rename-document" | "rename-folder" | "save-as-template";
  initialValue: string;
}

export interface DocumentConfirmDialogState {
  kind: "delete-document" | "delete-folder";
}

interface NameDialogProps {
  state: DocumentNameDialogState | null;
  busy?: boolean;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

interface ConfirmDialogProps {
  state: DocumentConfirmDialogState | null;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DocumentNameDialog({ state, busy = false, onCancel, onSubmit }: NameDialogProps) {
  const { t } = useTranslation("documents");
  const [value, setValue] = useState("");
  // Render-phase reset (React's "adjusting state when a prop changes" pattern):
  // each time the dialog opens with a new state object, seed the input value.
  const [prevState, setPrevState] = useState<DocumentNameDialogState | null>(null);
  if (state !== prevState) {
    setPrevState(state);
    setValue(state?.initialValue ?? "");
  }

  if (!state) return null;

  const titleMap: Record<DocumentNameDialogState["mode"], string> = {
    "create-document": t("dialogs.createDocumentTitle"),
    "create-folder": t("dialogs.createFolderTitle"),
    "rename-document": t("dialogs.renameDocumentTitle"),
    "rename-folder": t("dialogs.renameFolderTitle"),
    "save-as-template": t("templates.saveAsTitle"),
  };

  const labelMap: Record<DocumentNameDialogState["mode"], string> = {
    "create-document": t("dialogs.documentNameLabel"),
    "create-folder": t("dialogs.folderNameLabel"),
    "rename-document": t("dialogs.documentNameLabel"),
    "rename-folder": t("dialogs.folderNameLabel"),
    "save-as-template": t("templates.saveAsLabel"),
  };

  const submitLabelMap: Record<DocumentNameDialogState["mode"], string> = {
    "create-document": t("dialogs.create"),
    "create-folder": t("dialogs.create"),
    "rename-document": t("dialogs.save"),
    "rename-folder": t("dialogs.save"),
    "save-as-template": t("templates.saveAsConfirm"),
  };

  const subtitleMap: Record<DocumentNameDialogState["mode"], string> = {
    "create-document": t("dialogs.createDocumentDescription"),
    "create-folder": t("dialogs.createFolderDescription"),
    "rename-document": t("dialogs.renameDocumentDescription"),
    "rename-folder": t("dialogs.renameFolderDescription"),
    "save-as-template": t("templates.saveAsDescription"),
  };

  const iconMap: Record<DocumentNameDialogState["mode"], ReactNode> = {
    "create-document": <Icon.FileText size={18} />,
    "create-folder": <Icon.Layers size={18} />,
    "rename-document": <Icon.Edit size={18} />,
    "rename-folder": <Icon.Edit size={18} />,
    "save-as-template": <Icon.Star size={18} />,
  };

  const trimmed = value.trim();

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      title={titleMap[state.mode]}
      subtitle={subtitleMap[state.mode]}
      icon={iconMap[state.mode]}
    >
      <form
        className="flex flex-col gap-4 p-1"
        onSubmit={(event) => {
          event.preventDefault();
          if (!trimmed) return;
          onSubmit(trimmed);
        }}
      >
        <label className="text-xs font-medium text-txt-3">
          {labelMap[state.mode]}
        </label>
        <Input
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={labelMap[state.mode]}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" icon={<Icon.X size={14} />} onClick={onCancel}>
            {t("actions.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            icon={state.mode.startsWith("create") ? <Icon.Plus size={14} /> : <Icon.Check size={14} />}
            loading={busy}
            disabled={!trimmed}
          >
            {submitLabelMap[state.mode]}
          </Button>
        </div>
      </form>
    </BaseModal>
  );
}

export function DocumentDeleteDialog({ state, busy = false, onCancel, onConfirm }: ConfirmDialogProps) {
  const { t } = useTranslation("documents");
  if (!state) return null;

  const title = state.kind === "delete-document"
    ? t("dialogs.deleteDocumentTitle")
    : t("dialogs.deleteFolderTitle");
  const description = state.kind === "delete-document"
    ? t("prompts.confirmDeleteDocument")
    : t("prompts.confirmDeleteFolder");

  return (
    <ConfirmDialog
      title={title}
      description={description}
      confirmLabel={t("actions.delete")}
      cancelLabel={t("actions.cancel")}
      loading={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
      icon={<Icon.Trash size={20} />}
      danger
    />
  );
}
