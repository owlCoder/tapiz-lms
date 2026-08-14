import { useState } from "react";
import { Button, FormError, Input, SidePanel, Textarea } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { ContentCollection } from "@tapizlabs/sdk/content-library";

export interface CollectionSidePanelProps {
  isOpen: boolean;
  collection: ContentCollection | null;
  labels: {
    createTitle: string;
    editTitle: string;
    createSubtitle: string;
    editSubtitle: string;
    name: string;
    description: string;
    submitCreate: string;
    submitEdit: string;
    cancel: string;
  };
  isPending?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (input: { id?: number; title: string; description: string | null }) => void;
}

export function CollectionSidePanel({ isOpen, collection, labels, isPending = false, error, onClose, onSubmit }: CollectionSidePanelProps) {
  const isEdit = collection !== null;
  const [title, setTitle] = useState(collection?.title ?? "");
  const [description, setDescription] = useState(collection?.description ?? "");

  const submit = () => {
    const normalizedTitle = title.trim();
    if (!normalizedTitle) return;
    onSubmit({ id: collection?.id, title: normalizedTitle, description: description.trim() || null });
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? labels.editTitle : labels.createTitle}
      subtitle={isEdit ? labels.editSubtitle : labels.createSubtitle}
      icon={isEdit ? <Icon.Edit size={18} className="text-primary-300" /> : <Icon.FolderPlus size={18} className="text-primary-300" />}
      closeLabel={labels.cancel}
      footer={
        <div className="flex gap-2">
          <Button type="button" variant="primary" fullWidth icon={<Icon.Check size={14} />} loading={isPending} disabled={!title.trim()} onClick={submit}>
            {isEdit ? labels.submitEdit : labels.submitCreate}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onClose} disabled={isPending}>
            {labels.cancel}
          </Button>
        </div>
      }
    >
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3" htmlFor="content-library-title">{labels.name}</label>
          <Input id="content-library-title" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3" htmlFor="content-library-description">{labels.description}</label>
          <Textarea id="content-library-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={5} />
        </div>
        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
