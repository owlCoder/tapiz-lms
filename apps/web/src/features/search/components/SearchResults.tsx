import type { SearchItem, SearchSection } from "../models/search";
import { SearchRow } from "./SearchRow";

interface Props {
  sections: SearchSection[];
  /** Position in the whole list of the row the arrow keys are on. */
  activeIndex: number;
  /** Draw the sections side by side, as an overview of the pages. */
  overview: boolean;
  onHover: (index: number) => void;
  onSelect: (item: SearchItem) => void;
}

export function SearchResults({ sections, activeIndex, overview, onHover, onSelect }: Props) {
  const offsets = sections.map((_, s) => sections.slice(0, s).reduce((sum, section) => sum + section.items.length, 0));
  return (
    <div className={overview ? "search-overview" : "search-list"} role="listbox">
      {sections.map((section, s) => (
        <section key={section.key} role="group" aria-label={section.title}>
          <h2>{section.title}</h2>
          {section.items.map((item, i) => (
            <SearchRow
              key={item.id}
              item={item}
              compact={overview}
              active={offsets[s] + i === activeIndex}
              onHover={() => onHover(offsets[s] + i)}
              onSelect={() => onSelect(item)}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
