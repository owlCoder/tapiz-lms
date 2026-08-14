import { useState } from "react";
import { Button, Folder, InfoBanner, SearchInput } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { CollectionSidePanel, ContentLibrarySurface, useContentLibrary } from "../../features/content-library";
import type { ContentCollection } from "@tapizlabs/sdk/content-library";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { useApiError } from "../../shared/hooks/useApiError";
import { useToast } from "../../shared/hooks/useToast";

export default function ContentLibraryPage() {
  const { t } = useNamespace("common");
  const { user } = useAuth();
  const canEdit = user?.role === "assistant";
  const [search, setSearch] = useState("");
  const [panelCollection, setPanelCollection] = useState<ContentCollection | null>(null);
  const [isPanelOpen, setPanelOpen] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const collections = useContentLibrary(search.trim());
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();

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

  const submit = (input: { id?: number; title: string; description: string | null }) => {
    setPanelError(null);
    if (input.id === undefined) {
      collections.createCollection.mutate(
        { scope: "faculty", subjectId: null, title: input.title, description: input.description, references: [] },
        {
          onSuccess: () => { closePanel(); showToast(t("contentLibrary.created"), true); },
          onError: (error) => setPanelError(resolveApiError(error, t("contentLibrary.createError"))),
        },
      );
      return;
    }
    collections.updateCollection.mutate(
      { id: input.id, input: { title: input.title, description: input.description } },
      {
        onSuccess: () => { closePanel(); showToast(t("contentLibrary.updated"), true); },
        onError: (error) => setPanelError(resolveApiError(error, t("contentLibrary.updateError"))),
      },
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<Folder size={18} />}
        title={t("contentLibrary.title")}
        subtitle={t("contentLibrary.subtitle")}
        actions={canEdit ? <Button variant="primary" icon={<Folder size={14} />} onClick={openCreate}>{t("contentLibrary.create")}</Button> : undefined}
      />

      {!canEdit ? <InfoBanner text={t("contentLibrary.readOnly")} /> : null}

      <div className="flex justify-end">
        <SearchInput value={search} onChange={setSearch} placeholder={t("contentLibrary.searchPlaceholder")} clearable />
      </div>

      <ContentLibrarySurface
        collections={collections.data ?? []}
        canEdit={canEdit}
        onCreate={canEdit ? openCreate : undefined}
        onEdit={canEdit ? openEdit : undefined}
        labels={{
          title: t("contentLibrary.collection"),
          references: t("contentLibrary.references"),
          create: t("contentLibrary.create"),
          empty: search.trim() ? t("contentLibrary.noSearchResults") : t("contentLibrary.empty"),
          emptyDescription: search.trim() ? t("contentLibrary.noSearchResultsDescription") : t("contentLibrary.emptyDescription"),
          state: { draft: t("contentLibrary.states.draft"), published: t("contentLibrary.states.published"), archived: t("contentLibrary.states.archived") },
          edit: t("contentLibrary.edit"),
          readOnly: t("contentLibrary.readOnly"),
        }}
      />

      {canEdit ? <CollectionSidePanel
        key={`${isPanelOpen ? "open" : "closed"}-${panelCollection?.id ?? "new"}`}
        isOpen={isPanelOpen}
        collection={panelCollection}
        labels={{
          createTitle: t("contentLibrary.createTitle"),
          editTitle: t("contentLibrary.editTitle"),
          createSubtitle: t("contentLibrary.createSubtitle"),
          editSubtitle: t("contentLibrary.editSubtitle"),
          name: t("contentLibrary.name"),
          description: t("contentLibrary.description"),
          submitCreate: t("common.create"),
          submitEdit: t("contentLibrary.save"),
          cancel: t("common.cancel"),
        }}
        isPending={collections.createCollection.isPending || collections.updateCollection.isPending}
        error={panelError}
        onClose={closePanel}
        onSubmit={submit}
      /> : null}
    </div>
  );
}
