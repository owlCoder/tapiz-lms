import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Edit,
  Eye,
  FileText,
  Folder,
  InfoBanner,
  SearchInput,
  Select,
  Surface,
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

export default function ContentLibraryPage() {
  const { t } = useNamespace("common");
  const { user } = useAuth();
  const canEdit = user?.role === "assistant";
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState<CollectionState | "">("");
  const [scopeFilter, setScopeFilter] = useState<CollectionScope | "">("");
  const [taxonomyFilter, setTaxonomyFilter] = useState<number | null>(null);
  const [panelCollection, setPanelCollection] = useState<ContentCollection | null>(null);
  const [viewerCollection, setViewerCollection] = useState<ContentCollection | null>(null);
  const [isPanelOpen, setPanelOpen] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const collections = useContentLibrary(
    {
      search: search.trim() || undefined,
      state: stateFilter || undefined,
      scope: scopeFilter || undefined,
      taxonomyId: taxonomyFilter ?? undefined,
    },
    canEdit,
  );
  const subjects = useAssistantSubjects(canEdit);
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();

  const rows = useMemo(() => collections.data ?? [], [collections.data]);
  const taxonomies = collections.taxonomies.data ?? [];
  const registeredReferences = collections.references.data ?? [];
  const contentTypeLabels: Record<ContentType, string> = {
    document: t("nav.documents"),
    deck: t("nav.slides"),
    form: t("nav.forms"),
    material: t("nav.materials"),
    quiz: t("contentLibrary.types.quiz", { defaultValue: "Квиз" }),
    practical_activity: t("contentLibrary.types.practicalActivity", {
      defaultValue: "Практична активност",
    }),
  };
  const stats = useMemo(
    () => ({
      total: rows.length,
      draft: rows.filter((collection) => collection.state === "draft").length,
      published: rows.filter((collection) => collection.state === "published").length,
      references: rows.reduce(
        (sum, collection) => sum + collection.references.length,
        0,
      ),
    }),
    [rows],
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

  const submit = (input: SaveCollectionDraftInput) => {
    setPanelError(null);
    collections.saveCollection.mutate(input, {
      onSuccess: () => {
        closePanel();
        showToast(
          input.publish
            ? t("contentLibrary.publishSuccess", {
                defaultValue: "Колекција је објављена.",
              })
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
      onSuccess: () =>
        showToast(
          t("contentLibrary.publishSuccess", {
            defaultValue: "Колекција је објављена.",
          }),
          true,
        ),
      onError: (error) =>
        showToast(
          resolveApiError(
            error,
            t("contentLibrary.publishError", {
              defaultValue: "Колекција није могла да се објави.",
            }),
          ),
          false,
        ),
    });
  };

  const archive = (collection: ContentCollection) => {
    if (
      !window.confirm(
        t("contentLibrary.archiveConfirm", {
          defaultValue: "Архивирати ову колекцију?",
        }),
      )
    )
      return;
    collections.archiveCollection.mutate(collection.id, {
      onSuccess: () => {
        closePanel();
        setViewerCollection(null);
        showToast(
          t("contentLibrary.archiveSuccess", {
            defaultValue: "Колекција је архивирана.",
          }),
          true,
        );
      },
      onError: (error) =>
        showToast(
          resolveApiError(
            error,
            t("contentLibrary.archiveError", {
              defaultValue: "Колекција није могла да се архивира.",
            }),
          ),
          false,
        ),
    });
  };

  const taxonomyPending =
    collections.createTaxonomy.isPending ||
    collections.renameTaxonomy.isPending ||
    collections.archiveTaxonomy.isPending;

  return (
    <div className="min-w-0 space-y-5">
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
          <div><p className="text-2xl font-semibold text-txt-1">{stats.total}</p><p className="text-xs text-txt-3">{t("contentLibrary.stats.collections", { defaultValue: "Колекције" })}</p></div>
        </Surface>
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><Edit size={18} /></div>
          <div><p className="text-2xl font-semibold text-txt-1">{stats.draft}</p><p className="text-xs text-txt-3">{t("contentLibrary.states.draft")}</p></div>
        </Surface>
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><Eye size={18} /></div>
          <div><p className="text-2xl font-semibold text-txt-1">{stats.published}</p><p className="text-xs text-txt-3">{t("contentLibrary.states.published")}</p></div>
        </Surface>
        <Surface className="flex items-center gap-3 p-4" radius="lg">
          <div className="rounded-lg bg-surface-2 p-2"><FileText size={18} /></div>
          <div><p className="text-2xl font-semibold text-txt-1">{stats.references}</p><p className="text-xs text-txt-3">{t("contentLibrary.references")}</p></div>
        </Surface>
      </div>

      {canEdit ? (
        <ContentLibraryTaxonomySurface
          taxonomies={taxonomies}
          isPending={taxonomyPending}
          labels={{
            title: t("contentLibrary.taxonomy.title", {
              defaultValue: "Ознаке и категорије",
            }),
            description: t("contentLibrary.taxonomy.description", {
              defaultValue:
                "Организујте садржај ознакама и категоријама које се могу применити на референце у колекцијама.",
            }),
            name: t("contentLibrary.taxonomy.name", {
              defaultValue: "Назив ознаке",
            }),
            kind: t("contentLibrary.taxonomy.kind", { defaultValue: "Тип" }),
            tag: t("contentLibrary.taxonomy.tag", { defaultValue: "Ознака" }),
            category: t("contentLibrary.taxonomy.category", {
              defaultValue: "Категорија",
            }),
            add: t("common.add"),
            rename: t("contentLibrary.taxonomy.rename", {
              defaultValue: "Преименуј",
            }),
            archive: t("contentLibrary.archive", { defaultValue: "Архивирај" }),
            archiveConfirm: t("contentLibrary.taxonomy.archiveConfirm", {
              defaultValue: "Архивирати ову ознаку?",
            }),
            empty: t("contentLibrary.taxonomy.empty", {
              defaultValue: "Још нема ознака ни категорија.",
            }),
            save: t("common.save"),
            cancel: t("common.cancel"),
          }}
          onCreate={(input) => collections.createTaxonomy.mutate(input)}
          onRename={(id, name) =>
            collections.renameTaxonomy.mutate({ id, name })
          }
          onArchive={(id) => collections.archiveTaxonomy.mutate(id)}
        />
      ) : null}

      <Surface className="p-3" radius="lg">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t("contentLibrary.searchPlaceholder")}
            clearable
          />
          <Select
            value={stateFilter}
            onChange={(event) =>
              setStateFilter(event.target.value as CollectionState | "")
            }
            aria-label={t("contentLibrary.filterState", { defaultValue: "Стање" })}
          >
            <option value="">{t("contentLibrary.allStates", { defaultValue: "Сва стања" })}</option>
            <option value="draft">{t("contentLibrary.states.draft")}</option>
            <option value="published">{t("contentLibrary.states.published")}</option>
            <option value="archived">{t("contentLibrary.states.archived")}</option>
          </Select>
          <Select
            value={scopeFilter}
            onChange={(event) =>
              setScopeFilter(event.target.value as CollectionScope | "")
            }
            aria-label={t("contentLibrary.filterScope", { defaultValue: "Опсег" })}
          >
            <option value="">{t("contentLibrary.allScopes", { defaultValue: "Сви опсези" })}</option>
            <option value="faculty">{t("contentLibrary.scopeFaculty", { defaultValue: "Факултет" })}</option>
            <option value="subject">{t("contentLibrary.scopeSubject", { defaultValue: "Предмет" })}</option>
          </Select>
          {canEdit ? (
            <Select
              value={taxonomyFilter ?? ""}
              onChange={(event) =>
                setTaxonomyFilter(Number(event.target.value) || null)
              }
              aria-label={t("contentLibrary.filterTaxonomy", {
                defaultValue: "Ознака",
              })}
            >
              <option value="">{t("contentLibrary.allTaxonomies", { defaultValue: "Све ознаке" })}</option>
              {taxonomies.map((taxonomy) => (
                <option key={taxonomy.id} value={taxonomy.id}>{taxonomy.name}</option>
              ))}
            </Select>
          ) : (
            <div className="flex items-center justify-end">
              <Badge variant="muted">{t("contentLibrary.states.published")}</Badge>
            </div>
          )}
        </div>
      </Surface>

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
          stateLabel: t("contentLibrary.filterState", { defaultValue: "Стање" }),
          scopeLabel: t("contentLibrary.filterScope", { defaultValue: "Опсег" }),
          references: t("contentLibrary.references"),
          create: t("contentLibrary.create"),
          empty: search.trim()
            ? t("contentLibrary.noSearchResults")
            : t("contentLibrary.empty"),
          emptyDescription: search.trim()
            ? t("contentLibrary.noSearchResultsDescription")
            : t("contentLibrary.emptyDescription"),
          state: {
            draft: t("contentLibrary.states.draft"),
            published: t("contentLibrary.states.published"),
            archived: t("contentLibrary.states.archived"),
          },
          scope: {
            faculty: t("contentLibrary.scopeFaculty", { defaultValue: "Факултет" }),
            subject: t("contentLibrary.scopeSubject", { defaultValue: "Предмет" }),
          },
          contentTypes: contentTypeLabels,
          view: t("contentLibrary.view", { defaultValue: "Отвори" }),
          edit: t("contentLibrary.edit"),
          publish: t("contentLibrary.publish", { defaultValue: "Објави" }),
          archive: t("contentLibrary.archive", { defaultValue: "Архивирај" }),
          readOnly: t("contentLibrary.readOnly"),
        }}
      />

      <CollectionViewerSidePanel
        isOpen={viewerCollection !== null}
        collection={viewerCollection}
        taxonomies={taxonomies}
        onClose={() => setViewerCollection(null)}
        labels={{
          references: t("contentLibrary.references"),
          empty: t("contentLibrary.noContent", {
            defaultValue: "Колекција још нема садржај.",
          }),
          scope: {
            faculty: t("contentLibrary.scopeFaculty", { defaultValue: "Факултет" }),
            subject: t("contentLibrary.scopeSubject", { defaultValue: "Предмет" }),
          },
          state: {
            draft: t("contentLibrary.states.draft"),
            published: t("contentLibrary.states.published"),
            archived: t("contentLibrary.states.archived"),
          },
          contentTypes: contentTypeLabels,
          taxonomy: t("contentLibrary.taxonomy.title", {
            defaultValue: "Ознаке и категорије",
          }),
          subject: t("nav.subject"),
          close: t("common.close"),
        }}
      />

      {canEdit ? (
        <CollectionSidePanel
          key={`${isPanelOpen ? "open" : "closed"}-${panelCollection?.id ?? "new"}`}
          isOpen={isPanelOpen}
          collection={panelCollection}
          subjects={(subjects.data ?? []).map(({ id, name, code }) => ({
            id,
            name,
            code,
          }))}
          taxonomies={taxonomies}
          registeredReferences={registeredReferences}
          labels={{
            createTitle: t("contentLibrary.createTitle"),
            editTitle: t("contentLibrary.editTitle"),
            createSubtitle: t("contentLibrary.createSubtitle"),
            editSubtitle: t("contentLibrary.editSubtitle"),
            name: t("contentLibrary.name"),
            description: t("contentLibrary.description"),
            scope: t("contentLibrary.filterScope", { defaultValue: "Опсег" }),
            scopeFaculty: t("contentLibrary.scopeFaculty", { defaultValue: "Факултет" }),
            scopeSubject: t("contentLibrary.scopeSubject", { defaultValue: "Предмет" }),
            subject: t("nav.subject"),
            sourceSubject: t("contentLibrary.sourceSubject", {
              defaultValue: "Предмет из ког додајете садржај",
            }),
            contentType: t("contentLibrary.contentType", {
              defaultValue: "Тип садржаја",
            }),
            searchContent: t("contentLibrary.searchContent", {
              defaultValue: "Претражите садржај...",
            }),
            availableContent: t("contentLibrary.availableContent", {
              defaultValue: "Доступан садржај",
            }),
            selectedContent: t("contentLibrary.selectedContent", {
              defaultValue: "Садржај у колекцији",
            }),
            selectedHint: t("contentLibrary.selectedHint", {
              defaultValue:
                "Додајте постојеће документе, презентације, форме, материјале, квизове и активности.",
            }),
            noContent: t("contentLibrary.noContent", {
              defaultValue: "Нема садржаја за изабране филтере.",
            }),
            add: t("common.add"),
            added: t("contentLibrary.added", { defaultValue: "Додато" }),
            remove: t("common.remove"),
            moveUp: t("contentLibrary.moveUp", { defaultValue: "Помери нагоре" }),
            moveDown: t("contentLibrary.moveDown", { defaultValue: "Помери надоле" }),
            taxonomy: t("contentLibrary.taxonomy.title", {
              defaultValue: "Ознаке и категорије",
            }),
            noTaxonomies: t("contentLibrary.taxonomy.empty", {
              defaultValue: "Још нема ознака ни категорија.",
            }),
            submitCreate: t("common.create"),
            submitEdit: t("contentLibrary.save"),
            savePublish: t("contentLibrary.savePublish", {
              defaultValue: "Сачувај и објави",
            }),
            archive: t("contentLibrary.archive", { defaultValue: "Архивирај" }),
            cancel: t("common.cancel"),
            contentTypes: contentTypeLabels,
          }}
          isPending={
            collections.saveCollection.isPending ||
            collections.archiveCollection.isPending
          }
          error={panelError}
          onClose={closePanel}
          onArchive={(id) => {
            const collection =
              rows.find((item) => item.id === id) ?? panelCollection;
            if (collection) archive(collection);
          }}
          onSubmit={submit}
        />
      ) : null}
    </div>
  );
}
