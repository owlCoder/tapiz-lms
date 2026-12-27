import { getCssVar } from "../../../../utils/theme";

/** Colours of the two series: the subject itself in the accent, the one compared with in amber. */
export function chartColors() {
  return {
    own: getCssVar("--tapiz-accent"),
    // Canvas cannot resolve CSS variables, so the second series is a literal.
    other: "#d97706",
    axis: getCssVar("--color-txt-3"),
    grid: getCssVar("--color-border"),
  };
}
