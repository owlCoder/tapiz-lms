import type { ContentCollection } from "@tapizlabs/sdk/content-library";
import { Search, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface CollectionListProps {
  collections: ContentCollection[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function CollectionList({ collections, selectedId, onSelect }: CollectionListProps) {
  const { t } = useNamespace("contentLibrary");

  if (collections.length === 0) {
    return <p className="flex items-center justify-center gap-2 p-6 text-sm text-txt-4"><Search size={15} aria-hidden />{t("contentLibrary.noSearchResults")}</p>;
  }

  return (
    <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
      {collections.map((collection) => {
        const selected = collection.id === selectedId;
        return (
          <li key={collection.id}>
            <button
              type="button"
              aria-current={selected || undefined}
              onClick={() => onSelect(collection.id)}
              className={`flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg py-2 pl-4 pr-2.5 text-left ${selected ? "tapiz-list-selected" : "text-txt-1 hover:bg-(--tapiz-hover)"}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{collection.title}</span>
                <span className={`block truncate text-xs ${selected ? "opacity-75" : "text-txt-4"}`}>
                  {t(collection.scope === "faculty" ? "contentLibrary.scopeFaculty" : "contentLibrary.scopeSubject")} · {t("contentLibrary.itemCount", { count: collection.references.length })}
                </span>
              </span>
              {collection.state !== "published" && (
                <span className={`shrink-0 ${selected ? "rounded-full bg-(--tapiz-card-bg)" : ""}`}>
                  <StatusBadge variant={collection.state === "draft" ? "warning" : "inactive"} label={t(`contentLibrary.states.${collection.state}`)} />
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
