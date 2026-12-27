import { useLayoutEffect, useState } from "react";
import { resolveSteps, type HelpStep, type ResolvedStep } from "../models/resolveSteps";

function same(before: ResolvedStep[], after: ResolvedStep[]) {
  return before.length === after.length && before.every((step, at) => step.topic === after[at].topic && step.target === after[at].target);
}

/** Follows the screen, so that late data and tabs change the steps. */
export function useHelpSteps(steps: readonly HelpStep[]) {
  const [resolved, setResolved] = useState<ResolvedStep[]>([]);

  useLayoutEffect(() => {
    function update() {
      const root = document.getElementById("sadrzaj");
      const next = root ? resolveSteps(steps, root) : [];
      setResolved((current) => (same(current, next) ? current : next));
    }
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "inert", "aria-hidden"] });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [steps]);

  return resolved;
}
