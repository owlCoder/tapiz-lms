import type { ContentLibraryTaxonomy } from "@tapizlabs/sdk/content-library";
import { Button, ChevronDown, ChevronUp, Tag, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { FilterChip } from "../../../shared/components/ui/FilterChip";

interface CollectionReferenceRowProps {
  title: string;
  typeLabel: string;
  taxonomies: ContentLibraryTaxonomy[];
  selectedTaxonomyIds: number[];
  onToggleTaxonomy: (id: number) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

/** One piece of content in the collection being edited. */
export function CollectionReferenceRow({ title, typeLabel, taxonomies, selectedTaxonomyIds, onToggleTaxonomy, onRemove, onMoveUp, onMoveDown }: CollectionReferenceRowProps) {
  const { t } = useNamespace("contentLibrary");

  return (
    <li className="space-y-2 rounded-xl border border-(--tapiz-card-border) p-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-txt-1">{title}</p>
          <p className="text-xs text-txt-4">{typeLabel}</p>
        </div>
        <Button variant="ghost" size="sm" icon={<ChevronUp size={15} />} disabled={!onMoveUp} aria-label={t("contentLibrary.moveUp")} onClick={onMoveUp} />
        <Button variant="ghost" size="sm" icon={<ChevronDown size={15} />} disabled={!onMoveDown} aria-label={t("contentLibrary.moveDown")} onClick={onMoveDown} />
        <Button variant="ghost" size="sm" icon={<Trash size={15} />} aria-label={t("contentLibrary.removeItem")} onClick={onRemove} />
      </div>
      {taxonomies.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {taxonomies.map((taxonomy) => (
            <FilterChip key={taxonomy.id} icon={<Tag size={12} />} label={taxonomy.name} active={selectedTaxonomyIds.includes(taxonomy.id)} onClick={() => onToggleTaxonomy(taxonomy.id)} />
          ))}
        </div>
      )}
    </li>
  );
}
