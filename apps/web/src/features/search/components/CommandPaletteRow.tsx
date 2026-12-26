import { useEffect, useRef, type ReactNode } from "react";
import { ArrowRight } from "@tapizlabs/ui";

interface Props {
  label: string;
  icon: ReactNode;
  active: boolean;
  onHover: () => void;
  onSelect: () => void;
}

/** One destination or command; keeps itself in view while the arrow keys move through the list. */
export function CommandPaletteRow({ label, icon, active, onHover, onSelect }: Props) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  return (
    <button ref={ref} type="button" onMouseMove={onHover} onClick={onSelect} className={`palette-row ${active ? "is-active" : ""}`}>
      <span aria-hidden="true">{icon}</span>
      <span className="truncate">{label}</span>
      <ArrowRight size={14} aria-hidden="true" />
    </button>
  );
}
