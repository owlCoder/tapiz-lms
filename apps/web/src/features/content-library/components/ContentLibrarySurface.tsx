import {
  Badge,
  Button,
  DataTable,
  Edit,
  Eye,
  Folder,
  Surface,
  Send,
} from "@tapizlabs/ui";
import { ThemedSplitEmptyState } from "../../../shared/components/ui/ThemedSplitEmptyState";
import type {
  ContentCollection,
  ContentType,
} from "@tapizlabs/sdk/content-library";

export interface ContentLibrarySurfaceProps {
  collections: ContentCollection[];
  labels: {
    title: string;
    stateLabel: string;
    scopeLabel: string;
    references: string;
    updatedAt: string;
    create: string;
    empty: string;
    emptyDescription: string;
    state: Record<ContentCollection["state"], string>;
    scope: Record<ContentCollection["scope"], string>;
    contentTypes: Record<ContentType, string>;
    view: string;
    edit: string;
    publish: string;
    archive: string;
    readOnly: string;
  };
  canEdit: boolean;
  currentUserId?: number;
  onCreate?: () => void;
  onView?: (collection: ContentCollection) => void;
  onEdit?: (collection: ContentCollection) => void;
  onPublish?: (collection: ContentCollection) => void;
  onArchive?: (collection: ContentCollection) => void;
}

function referenceSummary(collection: ContentCollection) {
  const counts = new Map<ContentType, number>();
  for (const reference of collection.references) {
    counts.set(reference.contentType, (counts.get(reference.contentType) ?? 0) + 1);
  }
  return [...counts.entries()];
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

/** Shared collection surface for assistant editors and student readers. */
export function ContentLibrarySurface({
  collections,
  labels,
  canEdit,
  currentUserId,
  onCreate,
  onView,
  onEdit,
  onPublish,
  onArchive,
}: ContentLibrarySurfaceProps) {
  const hasActions = Boolean(onView || (canEdit && (onEdit || onPublish || onArchive)));
  return (
    <Surface className="p-4" radius="xl">
      {collections.length === 0 ? (
        <ThemedSplitEmptyState
          icon={<Folder size={24} />}
          glyph="media"
          title={labels.empty}
          description={labels.emptyDescription}
          action={canEdit && onCreate ? (
            <Button variant="primary" icon={<Folder size={14} />} onClick={onCreate}>
              {labels.create}
            </Button>
          ) : undefined}
          aside={(
            <div className="space-y-2">
              <Badge variant="muted">{canEdit ? labels.references : labels.readOnly}</Badge>
              <p className="text-sm leading-6 text-txt-3">
                {canEdit ? labels.emptyDescription : labels.readOnly}
              </p>
            </div>
          )}
        />
      ) : (
        <DataTable
          data={collections}
          rowKey={(collection) => String(collection.id)}
          columns={[
            {
              id: "title",
              header: labels.title,
              cell: (collection) => (
                <div className="min-w-0">
                  <p className="truncate font-medium text-txt-1">{collection.title}</p>
                  {collection.description ? (
                    <p className="mt-0.5 max-w-[420px] truncate text-xs text-txt-3">
                      {collection.description}
                    </p>
                  ) : null}
                  {collection.references.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {referenceSummary(collection).map(([type, count]) => (
                        <Badge key={type} variant="muted">
                          {labels.contentTypes[type]} · {count}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ),
            },
            {
              id: "scope",
              header: labels.scopeLabel,
              cell: (collection) => <Badge variant="muted">{labels.scope[collection.scope]}</Badge>,
            },
            {
              id: "state",
              header: labels.stateLabel,
              cell: (collection) => <Badge>{labels.state[collection.state]}</Badge>,
            },
            {
              id: "updatedAt",
              header: labels.updatedAt,
              cell: (collection) => (
                <span className="whitespace-nowrap text-xs text-txt-2">
                  {formatUpdatedAt(collection.updatedAt)}
                </span>
              ),
            },
            {
              id: "references",
              header: labels.references,
              cell: (collection) => (
                <div className="min-w-[150px]">
                  <p className="font-medium text-txt-1">{collection.references.length}</p>
                  {collection.references.length > 0 ? (
                    <p className="mt-0.5 max-w-[230px] truncate text-xs text-txt-3">
                      {collection.references.slice(0, 3).map((reference) => reference.title).join(" · ")}
                      {collection.references.length > 3 ? ` · +${collection.references.length - 3}` : ""}
                    </p>
                  ) : null}
                </div>
              ),
            },
            ...(hasActions ? [{
              id: "actions",
              header: "",
              cell: (collection: ContentCollection) => {
                const owned = currentUserId !== undefined && collection.ownerId === currentUserId;
                return (
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {onView ? (
                      <Button type="button" variant="secondary" size="sm" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); onView(collection); }}>
                        {labels.view}
                      </Button>
                    ) : null}
                    {canEdit && owned && collection.state === "draft" && onEdit ? (
                      <Button type="button" variant="secondary" size="sm" icon={<Edit size={14} />} onClick={(event) => { event.stopPropagation(); onEdit(collection); }}>
                        {labels.edit}
                      </Button>
                    ) : null}
                    {canEdit && owned && collection.state === "draft" && collection.references.length > 0 && onPublish ? (
                      <Button icon={<Send size={14} />} type="button" variant="secondary" size="sm" onClick={(event) => { event.stopPropagation(); onPublish(collection); }}>
                        {labels.publish}
                      </Button>
                    ) : null}
                    {canEdit && owned && collection.state !== "archived" && onArchive ? (
                      <Button type="button" variant="secondary" size="sm" icon={<Folder size={14} />} onClick={(event) => { event.stopPropagation(); onArchive(collection); }}>
                        {labels.archive}
                      </Button>
                    ) : null}
                  </div>
                );
              },
            }] : []),
          ]}
        />
      )}
      {collections.length > 0 && !canEdit ? (
        <p className="mt-3 text-xs text-txt-3">{labels.readOnly}</p>
      ) : null}
    </Surface>
  );
}
