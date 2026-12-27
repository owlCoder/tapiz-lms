import { useEffect, useRef } from "react";
import { ArrowRight } from "@tapizlabs/ui";
import type { SearchItem } from "../models/search";

interface Props {
  item: SearchItem;
  active: boolean;
  /** A tile of the page overview shows the label alone. */
  compact?: boolean;
  onHover: () => void;
  onSelect: () => void;
}

/** One result; keeps itself in view while the arrow keys move through the list. */
export function SearchRow({ item, active, compact = false, onHover, onSelect }: Props) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  return (
    <button
      ref={ref}
      type="button"
      role="option"
      aria-selected={active}
      onMouseMove={onHover}
      onClick={onSelect}
      className={compact ? "search-link" : "search-row"}
    >
      <span className="search-icon" aria-hidden="true">{item.icon}</span>
      <span className="search-text">
        <span>{item.label}</span>
        {!compact && item.detail ? <small>{item.detail}</small> : null}
      </span>
      {!compact && <ArrowRight className="search-go" size={15} aria-hidden="true" />}
    </button>
  );
}
