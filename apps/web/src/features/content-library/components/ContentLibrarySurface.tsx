import { Badge, Button, DataTable, Edit, Folder, Surface } from "@tapizlabs/ui";
import { ThemedSplitEmptyState } from "../../../shared/components/ui/ThemedSplitEmptyState";
import type { ContentCollection } from "@tapizlabs/sdk/content-library";

export interface ContentLibrarySurfaceProps {
  collections: ContentCollection[];
  labels: {
    title: string;
    references: string;
    create: string;
    empty: string;
    emptyDescription: string;
    state: Record<ContentCollection["state"], string>;
    edit: string;
    readOnly: string;
  };
  canEdit: boolean;
  onCreate?: () => void;
  onEdit?: (collection: ContentCollection) => void;
}

/** Shared collection surface for assistant editors and student readers. */
export function ContentLibrarySurface({ collections, labels, canEdit, onCreate, onEdit }: ContentLibrarySurfaceProps) {
  return (
    <Surface className="p-4" radius="xl">
      {collections.length === 0 ? <ThemedSplitEmptyState
        icon={<Folder size={24} />}
        glyph="media"
        title={labels.empty}
        description={labels.emptyDescription}
        action={canEdit && onCreate ? <Button variant="primary" icon={<Folder size={14} />} onClick={onCreate}>{labels.create}</Button> : undefined}
        aside={<div className="space-y-2"><Badge variant="muted">{canEdit ? labels.references : labels.readOnly}</Badge><p className="text-sm leading-6 text-txt-3">{canEdit ? labels.emptyDescription : labels.readOnly}</p></div>}
      /> : <DataTable
        data={collections}
        rowKey={(collection) => String(collection.id)}
        columns={[
          { id: "title", header: labels.title, cell: (collection) => <div className="min-w-0"><p className="truncate font-medium text-txt-1">{collection.title}</p>{collection.description ? <p className="mt-0.5 truncate text-xs text-txt-3">{collection.description}</p> : null}</div> },
          { id: "state", header: labels.state.draft, cell: (collection) => <Badge>{labels.state[collection.state]}</Badge> },
          { id: "references", header: labels.references, cell: (collection) => collection.references.length },
          ...(canEdit && onEdit ? [{ id: "actions", header: "", cell: (collection: ContentCollection) => collection.ownerRole === "assistant" && collection.state === "draft" ? <Button type="button" variant="secondary" size="sm" icon={<Edit size={14} />} onClick={(event) => { event.stopPropagation(); onEdit(collection); }}>{labels.edit}</Button> : null }] : []),
        ]}
      />}
      {collections.length > 0 && !canEdit ? <p className="mt-3 text-xs text-txt-3">{labels.readOnly}</p> : null}
    </Surface>
  );
}
