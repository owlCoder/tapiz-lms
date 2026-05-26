import type { Incident, Langs, Severity, Status } from "../../types";

export interface IncidentRowProps {
  incident: Incident;
}

export type DeleteTarget = { kind: "incident" } | { kind: "update"; id: number } | null;

export interface IncidentMetaChange {
  severity?: Severity;
  status?: Status;
}

export interface IncidentRowHeaderProps {
  incident: Incident;
  language: string;
  open: boolean;
  onToggle: () => void;
}

export interface IncidentMetaEditorProps {
  severity: Severity;
  status: Status;
  onChange: (data: IncidentMetaChange) => void;
}

export interface IncidentTitleEditorProps {
  title: string;
  originalTitle: string;
  translations: Langs;
  savingTitle: boolean;
  savingTranslations: boolean;
  onTitleChange: (value: string) => void;
  onTranslationsChange: (value: Langs) => void;
  onSaveTitle: () => void;
  onSaveTranslations: () => void;
}

export interface IncidentUpdatesEditorProps {
  incident: Incident;
  editMessages: Record<number, string>;
  updateTranslations: Record<number, Langs>;
  newMessage: string;
  savingMessage: boolean;
  savingTranslations: boolean;
  addingUpdate: boolean;
  onEditMessage: (updateId: number, value: string) => void;
  onSaveMessage: (updateId: number) => void;
  onChangeTranslations: (updateId: number, value: Langs) => void;
  onSaveTranslations: (updateId: number) => void;
  onDeleteUpdate: (updateId: number) => void;
  onNewMessageChange: (value: string) => void;
  onAddUpdate: () => void;
}

export interface IncidentActionsProps {
  status: Status;
  resolving: boolean;
  onResolve: () => void;
  onDelete: () => void;
}

export interface IncidentDeleteDialogsProps {
  incident: Incident;
  deleteTarget: DeleteTarget;
  deletingIncident: boolean;
  deletingUpdate: boolean;
  onConfirmIncident: () => void;
  onConfirmUpdate: (updateId: number) => void;
  onCancel: () => void;
}
