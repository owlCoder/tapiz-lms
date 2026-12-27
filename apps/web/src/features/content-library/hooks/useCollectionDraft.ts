import { useState } from "react";
import type { CollectionScope, ContentCollection, ContentReference, ContentType } from "@tapizlabs/sdk/content-library";
import type { ContentSourceCatalogItem } from "../../../shared/hooks/useContentSourceCatalog";
import { CONTENT_TYPES, referenceKey } from "../models/content";
import type { CollectionReferenceDraft, SaveCollectionDraftInput } from "./useContentLibrary";

export interface DraftReference extends CollectionReferenceDraft {
  title: string;
  subjectId: number | null;
}

/** What is being written into the collection dialog, before it is saved. */
export function useCollectionDraft(collection: ContentCollection | null, registeredReferences: ContentReference[], firstSubjectId: number | null) {
  const isEdit = collection !== null;
  const [title, setTitle] = useState(collection?.title ?? "");
  const [description, setDescription] = useState(collection?.description ?? "");
  const [scope, setScope] = useState<CollectionScope>(collection?.scope ?? "faculty");
  const [subjectId, setSubjectId] = useState<number | null>(collection?.subjectId ?? null);
  const [sourceSubjectId, setSourceSubjectId] = useState<number | null>(collection?.subjectId ?? null);
  const [references, setReferences] = useState<DraftReference[]>(
    () => collection?.references.map(({ contentType, contentId, title, subjectId, taxonomyIds }) => ({ contentType, contentId, title, subjectId, taxonomyIds })) ?? [],
  );

  const effectiveSourceSubjectId = scope === "subject" ? subjectId : (sourceSubjectId ?? firstSubjectId);
  const canSubmit = Boolean(title.trim() && (scope === "faculty" || subjectId !== null));

  const keepSubject = (id: number) => setReferences((current) => current.filter((reference) => reference.subjectId === id));

  return {
    isEdit,
    title,
    setTitle,
    description,
    setDescription,
    scope,
    subjectId,
    sourceSubjectId: effectiveSourceSubjectId,
    setSourceSubjectId,
    references,
    canSubmit,
    changeScope: (next: CollectionScope) => {
      if (isEdit) return;
      setScope(next);
      if (next === "faculty") {
        setSubjectId(null);
        return;
      }
      const id = subjectId ?? effectiveSourceSubjectId;
      setSubjectId(id);
      if (id !== null) keepSubject(id);
    },
    changeSubject: (id: number | null) => {
      setSubjectId(id);
      if (!isEdit && id !== null) keepSubject(id);
    },
    add: (source: ContentSourceCatalogItem) => {
      const contentType = source.kind as ContentType;
      if (!CONTENT_TYPES.includes(contentType)) return;
      const key = referenceKey({ contentType, contentId: source.id });
      if (references.some((reference) => referenceKey(reference) === key)) return;
      const registered = registeredReferences.find((reference) => referenceKey(reference) === key);
      setReferences((current) => [
        ...current,
        { contentType, contentId: source.id, title: source.title, subjectId: source.subjectId, taxonomyIds: registered?.taxonomyIds ?? [] },
      ]);
    },
    remove: (index: number) => setReferences((current) => current.filter((_, i) => i !== index)),
    move: (index: number, direction: -1 | 1) =>
      setReferences((current) => {
        const target = index + direction;
        if (target < 0 || target >= current.length) return current;
        const next = [...current];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      }),
    toggleTaxonomy: (index: number, taxonomyId: number) =>
      setReferences((current) =>
        current.map((reference, i) => {
          if (i !== index) return reference;
          const taxonomyIds = reference.taxonomyIds.includes(taxonomyId)
            ? reference.taxonomyIds.filter((id) => id !== taxonomyId)
            : [...reference.taxonomyIds, taxonomyId];
          return { ...reference, taxonomyIds };
        }),
      ),
    toInput: (publish: boolean): SaveCollectionDraftInput => ({
      id: collection?.id,
      scope,
      subjectId: scope === "subject" ? subjectId : null,
      title: title.trim(),
      description: description.trim() || null,
      references: references.map(({ contentType, contentId, taxonomyIds }) => ({ contentType, contentId, taxonomyIds })),
      publish,
    }),
  };
}
