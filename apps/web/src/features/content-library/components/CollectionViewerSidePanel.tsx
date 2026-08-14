import { Badge, FileText, SidePanel, Surface } from "@tapizlabs/ui";
import type {
  ContentCollection,
  ContentLibraryTaxonomy,
  ContentType,
} from "@tapizlabs/sdk/content-library";

interface Props {
  isOpen: boolean;
  collection: ContentCollection | null;
  taxonomies?: ContentLibraryTaxonomy[];
  labels: {
    references: string;
    empty: string;
    scope: Record<ContentCollection["scope"], string>;
    state: Record<ContentCollection["state"], string>;
    contentTypes: Record<ContentType, string>;
    taxonomy: string;
    subject: string;
    close: string;
  };
  onClose: () => void;
}

export function CollectionViewerSidePanel({
  isOpen,
  collection,
  taxonomies = [],
  labels,
  onClose,
}: Props) {
  const taxonomyById = new Map(taxonomies.map((taxonomy) => [taxonomy.id, taxonomy]));

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={collection?.title ?? ""}
      subtitle={collection?.description ?? undefined}
      icon={<FileText size={18} />}
      closeLabel={labels.close}
      width="md"
    >
      {collection ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge>{labels.state[collection.state]}</Badge>
            <Badge variant="muted">{labels.scope[collection.scope]}</Badge>
            {collection.subjectId !== null ? (
              <Badge variant="muted">{labels.subject} #{collection.subjectId}</Badge>
            ) : null}
          </div>

          <Surface className="p-4" radius="lg">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-txt-1">{labels.references}</p>
              <Badge variant="muted">{collection.references.length}</Badge>
            </div>
            {collection.references.length === 0 ? (
              <p className="py-6 text-center text-xs text-txt-3">{labels.empty}</p>
            ) : (
              <ol className="space-y-2">
                {collection.references.map((reference, index) => {
                  const namedTaxonomies = reference.taxonomyIds
                    .map((id) => taxonomyById.get(id))
                    .filter((taxonomy): taxonomy is ContentLibraryTaxonomy => Boolean(taxonomy));
                  return (
                    <li
                      key={`${reference.contentType}:${reference.contentId}`}
                      className="rounded-lg border border-border-1 p-3"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-txt-2">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-txt-1">{reference.title}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <Badge variant="muted">{labels.contentTypes[reference.contentType]}</Badge>
                            {reference.subjectId !== null ? (
                              <span className="text-[11px] text-txt-3">
                                {labels.subject} #{reference.subjectId}
                              </span>
                            ) : null}
                          </div>
                          {namedTaxonomies.length > 0 ? (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-txt-3">
                                {labels.taxonomy}
                              </span>
                              {namedTaxonomies.map((taxonomy) => (
                                <Badge key={taxonomy.id} variant="muted">{taxonomy.name}</Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Surface>
        </div>
      ) : null}
    </SidePanel>
  );
}
