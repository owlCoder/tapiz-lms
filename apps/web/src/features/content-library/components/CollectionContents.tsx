import type { ContentCollection, ContentLibraryTaxonomy } from "@tapizlabs/sdk/content-library";
import { EmptyState, Layers } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useContentTypeLabels } from "../hooks/useContentTypeLabels";
import { referenceKey } from "../models/content";

interface CollectionContentsProps {
  collection: ContentCollection;
  taxonomies: ContentLibraryTaxonomy[];
}

/** What is in a collection, in the order it is meant to be read. */
export function CollectionContents({ collection, taxonomies }: CollectionContentsProps) {
  const { t } = useNamespace("contentLibrary");
  const typeLabels = useContentTypeLabels();
  const names = new Map(taxonomies.map((taxonomy) => [taxonomy.id, taxonomy.name]));

  if (collection.references.length === 0) {
    return <EmptyState size="compact" surface={false} icon={<Layers />} title={t("contentLibrary.emptyCollection")} description={t("contentLibrary.emptyCollectionHint")} />;
  }

  return (
    <ol className="space-y-2 text-left">
      {collection.references.map((reference, index) => {
        const tags = reference.taxonomyIds.map((id) => names.get(id)).filter(Boolean);
        return (
          <li key={referenceKey(reference)} className="flex items-start gap-3 rounded-xl border border-(--tapiz-card-border) p-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-bg-surface-muted) text-xs font-semibold text-txt-2">{index + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold wrap-break-word text-txt-1">{reference.title}</p>
              <p className="text-xs text-txt-4">{[typeLabels[reference.contentType], ...tags].join(" · ")}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
