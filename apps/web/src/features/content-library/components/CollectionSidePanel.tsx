import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  FormError,
  Input,
  Select,
  SidePanel,
  Surface,
  Textarea,
} from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type {
  CollectionScope,
  ContentCollection,
  ContentLibraryTaxonomy,
  ContentReference,
  ContentType,
} from "@tapizlabs/sdk/content-library";
import {
  useContentSourceCatalog,
  type ContentSourceCatalogItem,
} from "../../../shared/hooks/useContentSourceCatalog";
import type { CollectionReferenceDraft } from "../hooks/useContentLibrary";

interface SubjectOption {
  id: number;
  name: string;
  code: string;
}

interface DraftReference extends CollectionReferenceDraft {
  title: string;
  subjectId: number | null;
}

const CONTENT_TYPES: ContentType[] = [
  "document",
  "deck",
  "form",
  "material",
  "quiz",
  "practical_activity",
];

export interface CollectionSidePanelProps {
  isOpen: boolean;
  collection: ContentCollection | null;
  subjects: SubjectOption[];
  taxonomies: ContentLibraryTaxonomy[];
  registeredReferences: ContentReference[];
  labels: {
    createTitle: string;
    editTitle: string;
    createSubtitle: string;
    editSubtitle: string;
    name: string;
    description: string;
    scope: string;
    scopeFaculty: string;
    scopeSubject: string;
    subject: string;
    sourceSubject: string;
    contentType: string;
    searchContent: string;
    availableContent: string;
    selectedContent: string;
    selectedHint: string;
    noContent: string;
    add: string;
    added: string;
    remove: string;
    moveUp: string;
    moveDown: string;
    taxonomy: string;
    noTaxonomies: string;
    submitCreate: string;
    submitEdit: string;
    savePublish: string;
    archive: string;
    archiveConfirm: string;
    cancel: string;
    contentTypes: Record<ContentType, string>;
  };
  isPending?: boolean;
  error?: string | null;
  onClose: () => void;
  onArchive?: (id: number) => void;
  onSubmit: (input: {
    id?: number;
    scope: CollectionScope;
    subjectId: number | null;
    title: string;
    description: string | null;
    references: CollectionReferenceDraft[];
    publish?: boolean;
  }) => void;
}

function referenceKey(reference: { contentType: ContentType; contentId: number }) {
  return `${reference.contentType}:${reference.contentId}`;
}

export function CollectionSidePanel({
  isOpen,
  collection,
  subjects,
  taxonomies,
  registeredReferences,
  labels,
  isPending = false,
  error,
  onClose,
  onArchive,
  onSubmit,
}: CollectionSidePanelProps) {
  const isEdit = collection !== null;
  const [title, setTitle] = useState(collection?.title ?? "");
  const [description, setDescription] = useState(collection?.description ?? "");
  const [scope, setScope] = useState<CollectionScope>(collection?.scope ?? "faculty");
  const [subjectId, setSubjectId] = useState<number | null>(collection?.subjectId ?? null);
  const [sourceSubjectId, setSourceSubjectId] = useState<number | null>(collection?.subjectId ?? null);
  const [contentType, setContentType] = useState<ContentType>("document");
  const [contentSearch, setContentSearch] = useState("");
  const [references, setReferences] = useState<DraftReference[]>(
    collection?.references.map((reference) => ({
      contentType: reference.contentType,
      contentId: reference.contentId,
      title: reference.title,
      subjectId: reference.subjectId,
      taxonomyIds: reference.taxonomyIds,
    })) ?? [],
  );

  useEffect(() => {
    if (scope === "subject" && subjectId !== null) {
      setSourceSubjectId(subjectId);
      return;
    }
    if (sourceSubjectId === null && subjects[0]) setSourceSubjectId(subjects[0].id);
  }, [scope, sourceSubjectId, subjectId, subjects]);

  const sourceCatalog = useContentSourceCatalog(sourceSubjectId);
  const selectedKeys = useMemo(
    () => new Set(references.map(referenceKey)),
    [references],
  );
  const visibleSources = useMemo(() => {
    const needle = contentSearch.trim().toLocaleLowerCase();
    return (sourceCatalog.data ?? []).filter(
      (source) =>
        CONTENT_TYPES.includes(source.kind as ContentType) &&
        source.kind === contentType &&
        (!needle || source.title.toLocaleLowerCase().includes(needle)),
    );
  }, [contentSearch, contentType, sourceCatalog.data]);

  const canSubmit = Boolean(
    title.trim() && (scope === "faculty" || subjectId !== null),
  );

  const submit = (publish = false) => {
    const normalizedTitle = title.trim();
    if (!normalizedTitle || !canSubmit) return;
    onSubmit({
      id: collection?.id,
      scope,
      subjectId: scope === "subject" ? subjectId : null,
      title: normalizedTitle,
      description: description.trim() || null,
      references: references.map(({ contentType, contentId, taxonomyIds }) => ({
        contentType,
        contentId,
        taxonomyIds,
      })),
      publish,
    });
  };

  const addSource = (source: ContentSourceCatalogItem) => {
    if (!CONTENT_TYPES.includes(source.kind as ContentType)) return;
    const typedSource = {
      contentType: source.kind as ContentType,
      contentId: source.id,
    };
    if (selectedKeys.has(referenceKey(typedSource))) return;
    const registered = registeredReferences.find(
      (reference) => referenceKey(reference) === referenceKey(typedSource),
    );
    setReferences((current) => [
      ...current,
      {
        ...typedSource,
        title: source.title,
        subjectId: source.subjectId,
        taxonomyIds: registered?.taxonomyIds ?? [],
      },
    ]);
  };

  const removeReference = (index: number) =>
    setReferences((current) => current.filter((_, itemIndex) => itemIndex !== index));

  const moveReference = (index: number, direction: -1 | 1) => {
    setReferences((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const toggleTaxonomy = (index: number, taxonomyId: number) => {
    setReferences((current) =>
      current.map((reference, itemIndex) => {
        if (itemIndex !== index) return reference;
        const taxonomyIds = reference.taxonomyIds.includes(taxonomyId)
          ? reference.taxonomyIds.filter((id) => id !== taxonomyId)
          : [...reference.taxonomyIds, taxonomyId];
        return { ...reference, taxonomyIds };
      }),
    );
  };

  const handleScopeChange = (nextScope: CollectionScope) => {
    if (isEdit) return;
    setScope(nextScope);
    if (nextScope === "subject") {
      const nextSubjectId = subjectId ?? subjects[0]?.id ?? null;
      setSubjectId(nextSubjectId);
      setSourceSubjectId(nextSubjectId);
      if (nextSubjectId !== null) {
        setReferences((current) =>
          current.filter((reference) => reference.subjectId === nextSubjectId),
        );
      }
    } else {
      setSubjectId(null);
    }
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? labels.editTitle : labels.createTitle}
      subtitle={isEdit ? labels.editSubtitle : labels.createSubtitle}
      icon={isEdit ? <Icon.Edit size={18} className="text-primary-300" /> : <Icon.FolderPlus size={18} className="text-primary-300" />}
      closeLabel={labels.cancel}
      width="lg"
      footer={
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" variant="primary" fullWidth icon={<Icon.Check size={14} />} loading={isPending} disabled={!canSubmit} onClick={() => submit(false)}>
            {isEdit ? labels.submitEdit : labels.submitCreate}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.Eye size={14} />} loading={isPending} disabled={!canSubmit || references.length === 0} onClick={() => submit(true)}>
            {labels.savePublish}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onClose} disabled={isPending}>
            {labels.cancel}
          </Button>
        </div>
      }
    >
      <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); submit(false); }}>
        <Surface className="space-y-4 p-4" radius="lg">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-txt-3" htmlFor="content-library-title">{labels.name}</label>
            <Input id="content-library-title" autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-txt-3" htmlFor="content-library-description">{labels.description}</label>
            <Textarea id="content-library-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-txt-3">
              {labels.scope}
              <Select className="mt-1.5" value={scope} disabled={isEdit} onChange={(event) => handleScopeChange(event.target.value as CollectionScope)}>
                <option value="faculty">{labels.scopeFaculty}</option>
                <option value="subject">{labels.scopeSubject}</option>
              </Select>
            </label>
            {scope === "subject" ? <label className="block text-xs font-semibold text-txt-3">
              {labels.subject}
              <Select
                className="mt-1.5"
                value={subjectId ?? ""}
                disabled={isEdit}
                onChange={(event) => {
                  const next = Number(event.target.value) || null;
                  setSubjectId(next);
                  setSourceSubjectId(next);
                  if (!isEdit && next !== null) setReferences((current) => current.filter((reference) => reference.subjectId === next));
                }}
              >
                <option value="">—</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
              </Select>
            </label> : null}
          </div>
        </Surface>

        <Surface className="space-y-4 p-4" radius="lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-txt-1">{labels.availableContent}</p>
              <p className="mt-0.5 text-xs text-txt-3">{labels.selectedHint}</p>
            </div>
            <Badge variant="muted">{references.length}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-txt-3">
              {labels.sourceSubject}
              <Select className="mt-1.5" value={sourceSubjectId ?? ""} disabled={scope === "subject"} onChange={(event) => setSourceSubjectId(Number(event.target.value) || null)}>
                <option value="">—</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
              </Select>
            </label>
            <label className="block text-xs font-semibold text-txt-3">
              {labels.contentType}
              <Select className="mt-1.5" value={contentType} onChange={(event) => setContentType(event.target.value as ContentType)}>
                {CONTENT_TYPES.map((type) => <option key={type} value={type}>{labels.contentTypes[type]}</option>)}
              </Select>
            </label>
          </div>
          <Input value={contentSearch} onChange={(event) => setContentSearch(event.target.value)} placeholder={labels.searchContent} />
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {sourceCatalog.isLoading ? <p className="py-4 text-center text-xs text-txt-3">…</p> : visibleSources.length === 0 ? <p className="py-4 text-center text-xs text-txt-3">{labels.noContent}</p> : visibleSources.map((source) => {
              const typed = { contentType: source.kind as ContentType, contentId: source.id };
              const selected = selectedKeys.has(referenceKey(typed));
              return <div key={`${source.kind}:${source.id}`} className="flex items-center gap-3 rounded-lg border border-border-1 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-txt-1">{source.title}</p>
                  <p className="text-[11px] text-txt-3">{labels.contentTypes[source.kind as ContentType]}</p>
                </div>
                <Button type="button" size="sm" variant="secondary" icon={selected ? <Icon.Check size={13} /> : <Icon.Plus size={13} />} disabled={selected} onClick={() => addSource(source)}>
                  {selected ? labels.added : labels.add}
                </Button>
              </div>;
            })}
          </div>
        </Surface>

        <Surface className="space-y-3 p-4" radius="lg">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-txt-1">{labels.selectedContent}</p>
            <Badge variant="muted">{references.length}</Badge>
          </div>
          {references.length === 0 ? <p className="py-4 text-center text-xs text-txt-3">{labels.noContent}</p> : references.map((reference, index) => <div key={referenceKey(reference)} className="rounded-lg border border-border-1 p-3">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-txt-1">{reference.title}</p>
                <div className="mt-1 flex flex-wrap gap-1.5"><Badge variant="muted">{labels.contentTypes[reference.contentType]}</Badge><span className="text-[11px] text-txt-3">#{reference.contentId}</span></div>
              </div>
              <div className="flex gap-1">
                <Button type="button" size="sm" variant="secondary" icon={<Icon.ChevronUp size={13} />} disabled={index === 0} aria-label={labels.moveUp} onClick={() => moveReference(index, -1)} />
                <Button type="button" size="sm" variant="secondary" icon={<Icon.ChevronDown size={13} />} disabled={index === references.length - 1} aria-label={labels.moveDown} onClick={() => moveReference(index, 1)} />
                <Button type="button" size="sm" variant="secondary" icon={<Icon.Trash size={13} />} aria-label={labels.remove} onClick={() => removeReference(index)} />
              </div>
            </div>
            <div className="mt-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-txt-3">{labels.taxonomy}</p>
              {taxonomies.length === 0 ? <p className="text-xs text-txt-3">{labels.noTaxonomies}</p> : <div className="flex flex-wrap gap-2">{taxonomies.map((taxonomy) => <label key={taxonomy.id} className="flex cursor-pointer items-center gap-1.5 rounded-md border border-border-1 px-2 py-1 text-xs text-txt-2">
                <input type="checkbox" checked={reference.taxonomyIds.includes(taxonomy.id)} onChange={() => toggleTaxonomy(index, taxonomy.id)} />
                <span>{taxonomy.name}</span>
              </label>)}</div>}
            </div>
          </div>)}
        </Surface>

        {isEdit && collection?.state === "draft" && onArchive ? <Button type="button" variant="secondary" icon={<Icon.Archive size={14} />} disabled={isPending} onClick={() => { if (window.confirm(labels.archiveConfirm)) onArchive(collection.id); }}>
          {labels.archive}
        </Button> : null}
        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
