import { useState } from "react";
import {
  Badge,
  Button,
  Edit,
  Input,
  Plus,
  Select,
  Surface,
  Trash,
  X,
  Check,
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

  const create = () => {
    const normalized = name.trim();
    if (!normalized) return;
    onCreate({ kind, name: normalized });
    setName("");
  };

  return (
    <Surface className="p-4" radius="xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-txt-1">{labels.title}</p>
          <p className="mt-1 text-xs leading-5 text-txt-3">{labels.description}</p>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-[150px_minmax(180px,1fr)_auto] lg:w-[520px]">
          <Select value={kind} onChange={(event) => setKind(event.target.value as TaxonomyKind)} aria-label={labels.kind}>
            <option value="tag">{labels.tag}</option>
            <option value="category">{labels.category}</option>
          </Select>
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={labels.name} maxLength={120} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); create(); } }} />
          <Button type="button" variant="primary" icon={<Plus size={14} />} disabled={!name.trim()} loading={isPending} onClick={create}>{labels.add}</Button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {taxonomies.length === 0 ? <p className="text-xs text-txt-3">{labels.empty}</p> : taxonomies.map((taxonomy) => {
          const editing = editingId === taxonomy.id;
          return <div key={taxonomy.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-border-1 bg-surface-1 px-2.5 py-2">
            <Badge variant="muted">{taxonomy.kind === "tag" ? labels.tag : labels.category}</Badge>
            {editing ? <Input className="h-8 min-w-[160px]" value={editingName} onChange={(event) => setEditingName(event.target.value)} maxLength={120} autoFocus /> : <span className="max-w-[220px] truncate text-sm text-txt-1">{taxonomy.name}</span>}
            {editing ? <>
              <Button type="button" size="sm" variant="secondary" icon={<Check size={13} />} aria-label={labels.save} disabled={!editingName.trim() || isPending} onClick={() => { onRename(taxonomy.id, editingName.trim()); setEditingId(null); }}>{labels.save}</Button>
              <Button type="button" size="sm" variant="secondary" icon={<X size={13} />} aria-label={labels.cancel} onClick={() => setEditingId(null)} />
            </> : <>
              <Button type="button" size="sm" variant="secondary" icon={<Edit size={13} />} aria-label={labels.rename} onClick={() => { setEditingId(taxonomy.id); setEditingName(taxonomy.name); }} />
              <Button type="button" size="sm" variant="secondary" icon={<Trash size={13} />} aria-label={labels.archive} disabled={isPending} onClick={() => { if (window.confirm(labels.archiveConfirm)) onArchive(taxonomy.id); }} />
            </>}
          </div>;
        })}
      </div>
    </Surface>
  );
}
