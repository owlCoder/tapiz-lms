export interface HelpStep {
  /** `page.topic`: a `.title` and a `.body` message in the `help` namespace. */
  topic: string;
  /** The `data-help` mark the step points at. Without one the step is always shown. */
  anchor?: string;
}

export interface ResolvedStep extends HelpStep {
  target: HTMLElement | null;
}

const covered = '[aria-hidden="true"], [inert]';

/** Plain tables carry no mark of their own. */
const selector = (anchor: string) => (anchor === "table" ? "table, [data-help='table']" : `[data-help="${anchor}"]`);

function isShown(element: HTMLElement, root: Element) {
  for (let node: HTMLElement | null = element; node && node !== root; node = node.parentElement)
    if (node.hidden || node.matches(covered)) return false;
  return element.checkVisibility?.({ visibilityProperty: true }) ?? true;
}

/** Keeps the steps whose part of the screen is there. */
export function resolveSteps(steps: readonly HelpStep[], root: Element): ResolvedStep[] {
  return steps.flatMap<ResolvedStep>((step) => {
    if (!step.anchor) return [{ ...step, target: null }];
    const target = [...root.querySelectorAll<HTMLElement>(selector(step.anchor))].find((element) => isShown(element, root));
    return target ? [{ ...step, target }] : [];
  });
}
