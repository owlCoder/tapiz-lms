import { useMemo, useState } from "react";
import {
  Button,
  Edit,
  Eye,
  FileText,
  Folder,
  InfoBanner,
  SearchInput,
  Select,
  Surface,
  RefreshCw,
  X,
} from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import {
  CollectionSidePanel,
  CollectionViewerSidePanel,
  ContentLibrarySurface,
  ContentLibraryTaxonomySurface,
  useContentLibrary,
  type SaveCollectionDraftInput,
} from "../../features/content-library";
import type {
  CollectionScope,
  CollectionState,
  ContentCollection,
  ContentType,
} from "@tapizlabs/sdk/content-library";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { useApiError } from "../../shared/hooks/useApiError";
import { useToast } from "../../shared/hooks/useToast";
import { useAssistantSubjects } from "../../shared/hooks/useContentSourceCatalog";

const CONTENT_TYPES: ContentType[] = [
  "document",
  "deck",
  "form",
  "material",
  "quiz",
  "practical_activity",
];

export default function ContentLibraryPage() {
  const { t } = useNamespace(["contentLibrary", "common"]);
  const { user } = useAuth();
  const canEdit = user?.role === "assistant";
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState<CollectionState | "">("");
  const [scopeFilter, setScopeFilter] = useState<CollectionScope | "">("");
  const [contentTypeFilter, setContentTypeFilter] = useState<ContentType | "">("");
  const [taxonomyFilter, setTaxonomyFilter] = useState<number | null>(null);
  const [panelCollection, setPanelCollection] = useState<ContentCollection | null>(null);
  const [viewerCollection, setViewerCollection] = useState<ContentCollection | null>(null);
  const [isPanelOpen, setPanelOpen] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const hasActiveFilters = Boolean(
    search.trim() || stateFilter || scopeFilter || contentTypeFilter || taxonomyFilter,
  );
  const collections = useContentLibrary(
    {
      search: search.trim() || undefined,
      state: stateFilter || undefined,
      scope: scopeFilter || undefined,
      contentType: contentTypeFilter || undefined,
      taxonomyId: taxonomyFilter ?? undefined,
    },
    canEdit,
  );
  const subjects = useAssistantSubjects(canEdit);
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();

  const rows = useMemo(() => collections.data ?? [], [collections.data]);
  const statsRows = hasActiveFilters ? collections.overview.data ?? rows : rows;
  const taxonomies = collections.taxonomies.data ?? [];
  const registeredReferences = collections.references.data ?? [];
  const contentTypeLabels: Record<ContentType, string> = {
    document: t("nav.documents"),
    deck: t("nav.slides"),
    form: t("nav.forms"),
    material: t("nav.materials"),
    quiz: t("contentLibrary.types.quiz"),
    practical_activity: t("contentLibrary.types.practicalActivity"),
  };
  const stats = useMemo(
    () => ({
      total: statsRows.length,
      draft: statsRows.filter((collection) => collection.state === "draft").length,
      published: statsRows.filter((collection) => collection.state === "published").length,
      references: statsRows.reduce(
        (sum, collection) => sum + collection.references.length,
        0,
      ),
    }),
    [statsRows],
  );

  const closePanel = () => {
    setPanelOpen(false);
    setPanelError(null);
  };

  const openCreate = () => {
    setPanelCollection(null);
    setPanelError(null);
    setPanelOpen(true);
  };

  const openEdit = (collection: ContentCollection) => {
    setPanelCollection(collection);
    setPanelError(null);
    setPanelOpen(true);
  };

  const clearFilters = () => {
    setSearch("");
    setStateFilter("");
    setScopeFilter("");
    setContentTypeFilter("");
    setTaxonomyFilter(null);
  };

  const submit = (input: SaveCollectionDraftInput) => {
    setPanelError(null);
    collections.saveCollection.mutate(input, {
      onSuccess: () => {
        closePanel();
        showToast(
          input.publish
            ? t("contentLibrary.publishSuccess")
            : input.id === undefined
              ? t("contentLibrary.created")
              : t("contentLibrary.updated"),
          true,
        );
      },
      onError: (error) =>
        setPanelError(
          resolveApiError(
            error,
            input.id === undefined
              ? t("contentLibrary.createError")
              : t("contentLibrary.updateError"),
          ),
        ),
    });
  };

  const publish = (collection: ContentCollection) => {
    collections.publishCollection.mutate(collection.id, {
      onSuccess: () => showToast(t("contentLibrary.publishSuccess"), true),
      onError: (error) =>
        showToast(
          resolveApiError(error, t("contentLibrary.publishError")),
          false,
        ),
    });
  };

  const archive = (collection: ContentCollection) => {
    if (!window.confirm(t("contentLibrary.archiveConfirm"))) return;
    collections.archiveCollection.mutate(collection.id, {
      onSuccess: () => {
        closePanel();
        setViewerCollection(null);
        showToast(t("contentLibrary.archiveSuccess"), true);
      },
      onError: (error) =>
        showToast(
          resolveApiError(error, t("contentLibrary.archiveError")),
          false,
        ),
    });
  };

  const taxonomyError = (error: unknown) =>
    showToast(
      resolveApiError(error, t("contentLibrary.taxonomy.saveError")),
      false,
    );

  const taxonomyPending =
    collections.createTaxonomy.isPending ||
    collections.renameTaxonomy.isPending ||
    collections.archiveTaxonomy.isPending;

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        icon={<Folder size={18} />}
        title={t("contentLibrary.title")}
        subtitle={t("contentLibrary.subtitle")}
        actions={
          canEdit ? (
            <Button
              variant="primary"
              icon={<Folder size={14} />}
              onClick={openCreate}
            >
              {t("contentLibrary.create")}
            </Button>
          ) : undefined
        }
      />

      {!canEdit ? <InfoBanner text={t("contentLibrary.readOnly")} /> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><Folder size={18} /></div>
          <div>
            <p className="text-2xl font-semibold text-txt-1">{stats.total}</p>
            <p className="text-xs text-txt-3">{t("contentLibrary.stats.collections")}</p>
          </div>
        </Surface>
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><Edit size={18} /></div>
          <div>
            <p className="text-2xl font-semibold text-txt-1">{stats.draft}</p>
            <p className="text-xs text-txt-3">{t("contentLibrary.stats.draft")}</p>
          </div>
        </Surface>
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><Eye size={18} /></div>
          <div>
            <p className="text-2xl font-semibold text-txt-1">{stats.published}</p>
            <p className="text-xs text-txt-3">{t("contentLibrary.stats.published")}</p>
          </div>
        </Surface>
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><FileText size={18} /></div>
          <div>
            <p className="text-2xl font-semibold text-txt-1">{stats.references}</p>
            <p className="text-xs text-txt-3">{t("contentLibrary.stats.references")}</p>
          </div>
        </Surface>
      </div>

      {canEdit ? (
        <ContentLibraryTaxonomySurface
          taxonomies={taxonomies}
          isPending={taxonomyPending}
          labels={{
            title: t("contentLibrary.taxonomy.title"),
            description: t("contentLibrary.taxonomy.description"),
            name: t("contentLibrary.taxonomy.name"),
            kind: t("contentLibrary.taxonomy.kind"),
            tag: t("contentLibrary.taxonomy.tag"),
            category: t("contentLibrary.taxonomy.category"),
            tagsHeading: t("contentLibrary.taxonomy.tagsHeading"),
            categoriesHeading: t("contentLibrary.taxonomy.categoriesHeading"),
            add: t("common.add"),
            rename: t("contentLibrary.taxonomy.rename"),
            archive: t("contentLibrary.archive"),
            archiveConfirm: t("contentLibrary.taxonomy.archiveConfirm"),
            empty: t("contentLibrary.taxonomy.empty"),
            save: t("common.save"),
            cancel: t("common.cancel"),
          }}
          onCreate={(input) =>
            collections.createTaxonomy.mutate(input, { onError: taxonomyError })
          }
          onRename={(id, name) =>
            collections.renameTaxonomy.mutate({ id, name }, { onError: taxonomyError })
          }
          onArchive={(id) =>
            collections.archiveTaxonomy.mutate(id, { onError: taxonomyError })
          }
        />
      ) : null}

      <Surface className="p-3" radius="lg">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t("contentLibrary.searchPlaceholder")}
            clearable
          />
          <Select
            value={stateFilter}
            onChange={(event) => setStateFilter(event.target.value as CollectionState | "")}
            aria-label={t("contentLibrary.filterState")}
          >
            <option value="">{t("contentLibrary.allStates")}</option>
            <option value="draft">{t("contentLibrary.states.draft")}</option>
            <option value="published">{t("contentLibrary.states.published")}</option>
            <option value="archived">{t("contentLibrary.states.archived")}</option>
          </Select>
          <Select
            value={scopeFilter}
            onChange={(event) => setScopeFilter(event.target.value as CollectionScope | "")}
            aria-label={t("contentLibrary.filterScope")}
          >
            <option value="">{t("contentLibrary.allScopes")}</option>
            <option value="faculty">{t("contentLibrary.scopeFaculty")}</option>
            <option value="subject">{t("contentLibrary.scopeSubject")}</option>
          </Select>
          <Select
            value={contentTypeFilter}
            onChange={(event) => setContentTypeFilter(event.target.value as ContentType | "")}
            aria-label={t("contentLibrary.contentType")}
          >
            <option value="">{t("contentLibrary.allContentTypes")}</option>
            {CONTENT_TYPES.map((type) => (
              <option key={type} value={type}>{contentTypeLabels[type]}</option>
            ))}
          </Select>
          <Select
            value={taxonomyFilter ?? ""}
            onChange={(event) => setTaxonomyFilter(Number(event.target.value) || null)}
            aria-label={t("contentLibrary.filterTaxonomy")}
          >
            <option value="">{t("contentLibrary.allTaxonomies")}</option>
            {taxonomies.map((taxonomy) => (
              <option key={taxonomy.id} value={taxonomy.id}>{taxonomy.name}</option>
            ))}
          </Select>
        </div>
        {hasActiveFilters ? (
          <div className="mt-3 flex justify-end">
            <Button icon={<X size={14} />} type="button" variant="secondary" size="sm" onClick={clearFilters}>
              {t("contentLibrary.filters.clear")}
            </Button>
          </div>
        ) : null}
      </Surface>

      {collections.isLoading ? (
        <Surface className="p-8 text-center text-sm text-txt-3" radius="xl">
          {t("contentLibrary.loading")}
        </Surface>
      ) : collections.isError ? (
        <Surface className="space-y-3 p-8 text-center" radius="xl">
          <p className="text-sm text-txt-2">{t("contentLibrary.loadError")}</p>
          <Button icon={<RefreshCw size={14} />} type="button" variant="secondary" size="sm" onClick={() => void collections.refetch()}>
            {t("common.refresh")}
          </Button>
        </Surface>
      ) : (
        <ContentLibrarySurface
          collections={rows}
          canEdit={canEdit}
          currentUserId={user?.sub}
          onCreate={canEdit ? openCreate : undefined}
          onView={setViewerCollection}
          onEdit={canEdit ? openEdit : undefined}
          onPublish={canEdit ? publish : undefined}
          onArchive={canEdit ? archive : undefined}
          labels={{
            title: t("contentLibrary.collection"),
            stateLabel: t("contentLibrary.filterState"),
            scopeLabel: t("contentLibrary.filterScope"),
            references: t("contentLibrary.references"),
            updatedAt: t("contentLibrary.updatedAt"),
            create: t("contentLibrary.create"),
            empty: hasActiveFilters
              ? t("contentLibrary.noSearchResults")
              : t("contentLibrary.empty"),
            emptyDescription: hasActiveFilters
              ? t("contentLibrary.noSearchResultsDescription")
              : t("contentLibrary.emptyDescription"),
            state: {
              draft: t("contentLibrary.states.draft"),
              published: t("contentLibrary.states.published"),
              archived: t("contentLibrary.states.archived"),
            },
            scope: {
              faculty: t("contentLibrary.scopeFaculty"),
              subject: t("contentLibrary.scopeSubject"),
            },
            contentTypes: contentTypeLabels,
            view: t("contentLibrary.view"),
            edit: t("contentLibrary.edit"),
            publish: t("contentLibrary.publish"),
            archive: t("contentLibrary.archive"),
            readOnly: t("contentLibrary.readOnly"),
          }}
        />
      )}

      <CollectionViewerSidePanel
        isOpen={viewerCollection !== null}
        collection={viewerCollection}
        taxonomies={taxonomies}
        onClose={() => setViewerCollection(null)}
        labels={{
          references: t("contentLibrary.references"),
          empty: t("contentLibrary.noContent"),
          scope: {
            faculty: t("contentLibrary.scopeFaculty"),
            subject: t("contentLibrary.scopeSubject"),
          },
          state: {
            draft: t("contentLibrary.states.draft"),
            published: t("contentLibrary.states.published"),
            archived: t("contentLibrary.states.archived"),
          },
          contentTypes: contentTypeLabels,
          taxonomy: t("contentLibrary.taxonomy.title"),
          subject: t("nav.subject"),
          close: t("common.close"),
        }}
      />

      {canEdit ? (
        <CollectionSidePanel
          key={`${isPanelOpen ? "open" : "closed"}-${panelCollection?.id ?? "new"}`}
          isOpen={isPanelOpen}
          collection={panelCollection}
          subjects={(subjects.data ?? []).map(({ id, name, code }) => ({ id, name, code }))}
          taxonomies={taxonomies}
          registeredReferences={registeredReferences}
          labels={{
            createTitle: t("contentLibrary.createTitle"),
            editTitle: t("contentLibrary.editTitle"),
            createSubtitle: t("contentLibrary.createSubtitle"),
            editSubtitle: t("contentLibrary.editSubtitle"),
            name: t("contentLibrary.name"),
            description: t("contentLibrary.description"),
            scope: t("contentLibrary.filterScope"),
            scopeFaculty: t("contentLibrary.scopeFaculty"),
            scopeSubject: t("contentLibrary.scopeSubject"),
            subject: t("nav.subject"),
            sourceSubject: t("contentLibrary.sourceSubject"),
            contentType: t("contentLibrary.contentType"),
            searchContent: t("contentLibrary.searchContent"),
            availableContent: t("contentLibrary.availableContent"),
            selectedContent: t("contentLibrary.selectedContent"),
            selectedHint: t("contentLibrary.selectedHint"),
            noContent: t("contentLibrary.noContent"),
            add: t("common.add"),
            added: t("contentLibrary.added"),
            remove: t("common.remove"),
            moveUp: t("contentLibrary.moveUp"),
            moveDown: t("contentLibrary.moveDown"),
            taxonomy: t("contentLibrary.taxonomy.title"),
            noTaxonomies: t("contentLibrary.taxonomy.empty"),
            submitCreate: t("contentLibrary.create"),
            submitEdit: t("contentLibrary.save"),
            savePublish: t("contentLibrary.savePublish"),
            archive: t("contentLibrary.archive"),
            cancel: t("common.cancel"),
            contentTypes: contentTypeLabels,
          }}
          isPending={collections.saveCollection.isPending || collections.archiveCollection.isPending}
          error={panelError}
          onClose={closePanel}
          onArchive={(id) => {
            const collection = rows.find((item) => item.id === id) ?? panelCollection;
            if (collection) archive(collection);
          }}
          onSubmit={submit}
        />
      ) : null}
    </div>
  );
}
