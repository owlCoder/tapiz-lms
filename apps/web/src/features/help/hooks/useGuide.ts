import { useEffect, useState } from "react";
import type { HelpStep } from "../models/resolveSteps";
import { useHelpSteps } from "./useHelpSteps";

function reveal(target: HTMLElement | null) {
  if (!target) return;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const tall = target.getBoundingClientRect().height > window.innerHeight * 0.6;
  target.scrollIntoView?.({ behavior: still ? "instant" : "smooth", block: tall || window.innerWidth < 640 ? "start" : "center" });
}

/** The open step, outlined on screen. */
export function useGuide(definition: readonly HelpStep[]) {
  const steps = useHelpSteps(definition);
  const [selected, setSelected] = useState(0);
  const index = Math.max(0, Math.min(selected, steps.length - 1));
  const target = steps[index]?.target ?? null;

  useEffect(() => {
    if (!target) return;
    target.setAttribute("data-help-highlight", "");
    return () => target.removeAttribute("data-help-highlight");
  }, [target]);

  const go = (next: number) => {
    if (!steps[next]) return;
    setSelected(next);
    reveal(steps[next].target);
  };

  return { steps, index, target, go };
}
