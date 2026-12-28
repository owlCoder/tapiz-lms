import { useState } from "react";
import { Navigate } from "react-router-dom";
import type { ContentCollection } from "@stative/sdk/content-library";
import { Button, ConfirmDialog, EmptyState, Folder, FolderPlus, RefreshCw, Tag, Trash } from "@stative/ui";
import { useAuth } from "../../features/auth";
import {
  CollectionDetail,
  CollectionDialog,
  CollectionList,
  LibraryFilters,
  TaxonomyDialog,
  useContentLibrary,
  type LibraryFilterValues,
  type SaveCollectionDraftInput,
} from "../../features/content-library";
import { useNamespace } from "../../i18n/useNamespace";
import { ListDetail } from "../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../shared/hooks/useApiError";
import { useAssistantSubjects } from "../../shared/hooks/useContentSourceCatalog";
import { latestYears } from "../../shared/models/courses";
import { useToast } from "../../shared/hooks/useToast";

const NO_FILTERS: LibraryFilterValues = { search: "", state: "", scope: "", contentType: "", taxonomyId: null };

export default function ContentLibraryPage() {
  const { t } = useNamespace(["contentLibrary", "common"]);
  const { user } = useAuth();
  const canEdit = user?.role === "assistant";
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [filters, setFilters] = useState(NO_FILTERS);
  /** `"new"` for a new collection, a collection to change it, `null` when closed. */
  const [editing, setEditing] = useState<ContentCollection | "new" | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [archiving, setArchiving] = useState<ContentCollection | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const filtered = Boolean(filters.search.trim() || filters.state || filters.scope || filters.contentType || filters.taxonomyId);
  const library = useContentLibrary(
    {
      search: filters.search.trim() || undefined,
      state: filters.state || undefined,
      scope: filters.scope || undefined,
      contentType: filters.contentType || undefined,
      taxonomyId: filters.taxonomyId ?? undefined,
    },
    canEdit,
  );
  const subjects = useAssistantSubjects(canEdit);
  const rows = library.data ?? [];
  const taxonomies = library.taxonomies.data ?? [];
  // On a wide screen something is always open; a phone shows the list until a collection is chosen.
  const chosen = rows.find((row) => row.id === selectedId) ?? null;
  const selected = chosen ?? rows[0] ?? null;

  const fail = (key: string) => (error: unknown) => showToast(resolveApiError(error, t(key)), false);
  const openEditor = (target: ContentCollection | "new") => {
    setSaveError(null);
    setEditing(target);
  };

  const save = (input: SaveCollectionDraftInput) => {
    setSaveError(null);
    library.saveCollection.mutate(input, {
      onSuccess: () => {
        setEditing(null);
        showToast(t(input.publish ? "contentLibrary.publishSuccess" : input.id === undefined ? "contentLibrary.created" : "contentLibrary.updated"), true);
      },
      onError: (error) => setSaveError(resolveApiError(error, t(input.id === undefined ? "contentLibrary.createError" : "contentLibrary.updateError"))),
    });
  };

  const publish = (collection: ContentCollection) =>
    library.publishCollection.mutate(collection.id, {
      onSuccess: () => showToast(t("contentLibrary.publishSuccess"), true),
      onError: fail("contentLibrary.publishError"),
    });

  const archive = () => {
    if (!archiving) return;
    library.archiveCollection.mutate(archiving.id, {
      onSuccess: () => showToast(t("contentLibrary.archiveSuccess"), true),
      onError: fail("contentLibrary.archiveError"),
      onSettled: () => setArchiving(null),
    });
  };

  // Students study collections on their learning page.
  if (user?.role === "student") return <Navigate to="/dashboard/flashcards" replace />;

  const create = canEdit ? (
    <Button variant="primary" icon={<FolderPlus size={16} />} onClick={() => openEditor("new")}>{t("contentLibrary.create")}</Button>
  ) : undefined;

  return (
    <div className="min-w-0 space-y-3">
      <ScreenTitle title={t("contentLibrary.title")}>
        {canEdit && <Button variant="secondary" icon={<Tag size={16} />} onClick={() => setTagsOpen(true)}>{t("contentLibrary.taxonomy.title")}</Button>}
        {create}
      </ScreenTitle>

      {library.isLoading ? (
        <PageLoadingState />
      ) : library.isError ? (
        <EmptyState
          size="large"
          icon={<Folder />}
          title={t("contentLibrary.loadError")}
          action={<Button variant="secondary" icon={<RefreshCw size={16} />} onClick={() => void library.refetch()}>{t("common:common.refresh")}</Button>}
        />
      ) : rows.length === 0 && !filtered ? (
        <EmptyState
          size="large"
          icon={<Folder />}
          title={t("contentLibrary.empty")}
          description={t(canEdit ? "contentLibrary.emptyDescription" : "contentLibrary.readOnly")}
          action={create}
        />
      ) : (
        <ListDetail
          chosen={chosen !== null}
          list={(
            <>
              <LibraryFilters
                values={filters}
                full={canEdit}
                taxonomies={taxonomies}
                active={filtered}
                onChange={(next) => setFilters((current) => ({ ...current, ...next }))}
                onClear={() => setFilters(NO_FILTERS)}
              />
              <CollectionList collections={rows} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
            </>
          )}
          detail={selected && (
            <CollectionDetail
              key={selected.id}
              collection={selected}
              taxonomies={taxonomies}
              owned={canEdit && selected.ownerId === user?.sub}
              onBack={() => setSelectedId(null)}
              onEdit={() => openEditor(selected)}
              onPublish={() => publish(selected)}
              onArchive={() => setArchiving(selected)}
            />
          )}
        />
      )}

      {editing !== null && (
        <CollectionDialog
          collection={editing === "new" ? null : editing}
          subjects={latestYears(subjects.data ?? []).map(({ id, name, code }) => ({ id, name, code }))}
          taxonomies={taxonomies}
          registeredReferences={library.references.data ?? []}
          saving={library.saveCollection.isPending}
          error={saveError}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}

      {tagsOpen && (
        <TaxonomyDialog
          taxonomies={taxonomies}
          pending={library.createTaxonomy.isPending || library.renameTaxonomy.isPending || library.archiveTaxonomy.isPending}
          onCreate={(input) => library.createTaxonomy.mutate(input, { onError: fail("contentLibrary.taxonomy.saveError") })}
          onRename={(id, name) => library.renameTaxonomy.mutate({ id, name }, { onError: fail("contentLibrary.taxonomy.saveError") })}
          onArchive={(id) => library.archiveTaxonomy.mutate(id, { onError: fail("contentLibrary.taxonomy.saveError") })}
          onClose={() => setTagsOpen(false)}
        />
      )}

      {archiving && (
        <ConfirmDialog
          title={t("contentLibrary.archive")}
          description={t("contentLibrary.archiveConfirm")}
          confirmLabel={t("contentLibrary.archive")}
          danger
          icon={<Trash size={16} />}
          loading={library.archiveCollection.isPending}
          onConfirm={archive}
          onCancel={() => setArchiving(null)}
        />
      )}
    </div>
  );
}
