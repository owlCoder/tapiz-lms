import { Check } from "@tapizlabs/ui";
import type { DeckTemplate } from "../../templates/deckTemplates";
import { DeckThemePreview } from "../browser/DeckThemePreview";

interface DeckTemplateCardProps {
  template: DeckTemplate;
  selected: boolean;
  categoryLabel: string;
  onSelect: () => void;
}

export function DeckTemplateCard({ template, selected, categoryLabel, onSelect }: DeckTemplateCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border p-2 text-left ${selected ? "border-txt-1 bg-(--tapiz-bg-soft)" : "border-(--tapiz-card-border) hover:border-txt-3"}`}
    >
      <DeckThemePreview template={template} className="w-full" />
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-txt-1">{template.name}</span>
          <span className="block truncate text-2xs text-txt-4">{categoryLabel}</span>
        </span>
        {selected && (
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-(--tapiz-selected) text-(--tapiz-selected-fg)">
            <Check size={12} />
          </span>
        )}
      </span>
    </button>
  );
}
