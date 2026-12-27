import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useCardPlacement } from "../hooks/useCardPlacement";
import { useGuide } from "../hooks/useGuide";
import type { HelpStep } from "../models/resolveSteps";
import { HelpCard } from "./HelpCard";

/** The floating help of one page. The page stays usable beneath it. */
export function PageGuide({ steps, onClose }: { steps: readonly HelpStep[]; onClose: () => void }) {
  const guide = useGuide(steps);
  const card = useRef<HTMLElement>(null);
  const place = useCardPlacement(card, guide.target);
  const focused = useRef(false);

  useEffect(() => {
    if (focused.current || !card.current) return;
    focused.current = true;
    card.current.focus({ preventScroll: true });
  });

  useEffect(() => {
    // A dialog or a menu that takes Escape for itself keeps it.
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if ((event.target as Element).closest?.("[role='dialog'], [role='alertdialog']")) return;
      onClose();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [onClose]);

  return createPortal(
    <div className="help-floating" data-docked={place ? undefined : ""}>
      <HelpCard ref={card} steps={guide.steps} index={guide.index} style={place ?? undefined} onGo={guide.go} onClose={onClose} />
    </div>,
    document.body,
  );
}
