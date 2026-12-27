import type { ContentCollection, ContentLibraryTaxonomy } from "@tapizlabs/sdk/content-library";
import { Button, ChevronLeft, Edit, Send, StatusBadge, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { dateLocale } from "../../../utils/date";
import { CollectionContents } from "./CollectionContents";

interface CollectionDetailProps {
  collection: ContentCollection;
  taxonomies: ContentLibraryTaxonomy[];
  /** Its author sees what can still be done with it. */
  owned: boolean;
  onBack: () => void;
  onEdit: () => void;
  onPublish: () => void;
  onArchive: () => void;
}

export function CollectionDetail({ collection, taxonomies, owned, onBack, onEdit, onPublish, onArchive }: CollectionDetailProps) {
  const { t } = useNamespace("contentLibrary");
  const draft = collection.state === "draft";

  return (
    <article className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-start gap-3 border-b border-(--tapiz-card-border) p-4">
        <span className="lg:hidden">
          <Button variant="ghost" size="sm" icon={<ChevronLeft size={16} />} aria-label={t("contentLibrary.backToList")} title={t("contentLibrary.backToList")} onClick={onBack} />
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <h2 className="text-lg font-semibold wrap-break-word text-txt-1">{collection.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-txt-3">
            <StatusBadge variant={collection.state === "published" ? "success" : draft ? "warning" : "inactive"} label={t(`contentLibrary.states.${collection.state}`)} />
            <span>{t(collection.scope === "faculty" ? "contentLibrary.scopeFaculty" : "contentLibrary.scopeSubject")}</span>
            <span>{new Date(collection.updatedAt).toLocaleDateString(dateLocale())}</span>
          </p>
        </div>
        {owned && (
          <div className="flex flex-wrap items-center gap-2">
            {draft && collection.references.length > 0 && <Button variant="primary" size="sm" icon={<Send size={14} />} onClick={onPublish}>{t("contentLibrary.publish")}</Button>}
            {draft && <Button variant="secondary" size="sm" icon={<Edit size={14} />} onClick={onEdit}>{t("contentLibrary.edit")}</Button>}
            {collection.state !== "archived" && <Button variant="ghost" size="sm" icon={<Trash size={14} />} onClick={onArchive}>{t("contentLibrary.archive")}</Button>}
          </div>
        )}
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {collection.description && <p className="max-w-prose text-sm whitespace-pre-line text-txt-2">{collection.description}</p>}
        <CollectionContents collection={collection} taxonomies={taxonomies} />
      </div>
    </article>
  );
}
