import { useState } from "react";
import {
  Badge,
  Button,
  Check,
  Edit,
  Input,
  Plus,
  Select,
  Surface,
  Trash,
  X,
} from "@tapizlabs/ui";
import type {
  ContentLibraryTaxonomy,
  TaxonomyKind,
} from "@tapizlabs/sdk/content-library";

interface Props {
  taxonomies: ContentLibraryTaxonomy[];
  labels: {
    title: string;
    description: string;
    name: string;
    kind: string;
    tag: string;
    category: string;
    tagsHeading: string;
    categoriesHeading: string;
    add: string;
    rename: string;
    archive: string;
    archiveConfirm: string;
    empty: string;
    save: string;
    cancel: string;
  };
  isPending?: boolean;
  onCreate: (input: { kind: TaxonomyKind; name: string }) => void;
  onRename: (id: number, name: string) => void;
  onArchive: (id: number) => void;
}

export function ContentLibraryTaxonomySurface({
  taxonomies,
  labels,
  isPending = false,
  onCreate,
  onRename,
  onArchive,
}: Props) {
  const [kind, setKind] = useState<TaxonomyKind>("tag");
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const tags = taxonomies.filter((taxonomy) => taxonomy.kind === "tag");
  const categories = taxonomies.filter((taxonomy) => taxonomy.kind === "category");

  const create = () => {
    const normalized = name.trim();
    if (!normalized) return;
    onCreate({ kind, name: normalized });
    setName("");
  };

  const renderTaxonomy = (taxonomy: ContentLibraryTaxonomy) => {
    const editing = editingId === taxonomy.id;
    return (
      <div
        key={taxonomy.id}
        className="flex min-w-0 items-center gap-2 rounded-lg border border-border-1 bg-surface-1 px-2.5 py-2"
      >
        {editing ? (
          <Input
            className="h-8 min-w-0 flex-1"
            value={editingName}
            onChange={(event) => setEditingName(event.target.value)}
            maxLength={120}
            autoFocus
            onKeyDown={(event) => {
              if (event.key === "Enter" && editingName.trim()) {
                event.preventDefault();
                onRename(taxonomy.id, editingName.trim());
                setEditingId(null);
              }
            }}
          />
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-txt-1">
            {taxonomy.name}
          </span>
        )}
        {editing ? (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Check size={13} />}
              aria-label={labels.save}
              disabled={!editingName.trim() || isPending}
              onClick={() => {
                onRename(taxonomy.id, editingName.trim());
                setEditingId(null);
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<X size={13} />}
              aria-label={labels.cancel}
              onClick={() => setEditingId(null)}
            />
          </>
        ) : (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Edit size={13} />}
              aria-label={labels.rename}
              onClick={() => {
                setEditingId(taxonomy.id);
                setEditingName(taxonomy.name);
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Trash size={13} />}
              aria-label={labels.archive}
              disabled={isPending}
              onClick={() => {
                if (window.confirm(labels.archiveConfirm)) onArchive(taxonomy.id);
              }}
            />
          </>
        )}
      </div>
    );
  };

  return (
    <Surface className="p-4" radius="xl">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-txt-1">{labels.title}</p>
          <p className="mt-1 text-xs leading-5 text-txt-3">{labels.description}</p>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-[150px_minmax(200px,1fr)_auto] xl:w-[560px]">
          <Select
            value={kind}
            onChange={(event) => setKind(event.target.value as TaxonomyKind)}
            aria-label={labels.kind}
          >
            <option value="tag">{labels.tag}</option>
            <option value="category">{labels.category}</option>
          </Select>
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={labels.name}
            maxLength={120}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                create();
              }
            }}
          />
          <Button
            type="button"
            variant="primary"
            icon={<Plus size={14} />}
            disabled={!name.trim()}
            loading={isPending}
            onClick={create}
          >
            {labels.add}
          </Button>
        </div>
      </div>

      {taxonomies.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border-1 px-4 py-5 text-center text-xs text-txt-3">
          {labels.empty}
        </div>
      ) : (
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {[
            { title: labels.tagsHeading, items: tags },
            { title: labels.categoriesHeading, items: categories },
          ].map((group) => (
            <div key={group.title} className="rounded-xl border border-border-1 p-3">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-txt-3">
                  {group.title}
                </p>
                <Badge variant="muted">{group.items.length}</Badge>
              </div>
              {group.items.length === 0 ? (
                <p className="py-2 text-xs text-txt-3">—</p>
              ) : (
                <div className="space-y-2">{group.items.map(renderTaxonomy)}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </Surface>
  );
}
