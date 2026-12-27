import type { DeckTemplate } from "../../templates/deckTemplates";

/** A theme drawn small, in its own colors. */
export function DeckThemePreview({ template, className = "w-20" }: { template: DeckTemplate; className?: string }) {
  const { palette } = template;

  return (
    <span aria-hidden className={`relative block aspect-video shrink-0 overflow-hidden rounded-md border border-(--tapiz-card-border) ${className}`} style={{ background: palette.background }}>
      <span className="absolute top-[14%] left-[8%] block h-[9%] w-[22%] rounded-full" style={{ background: palette.accent }} />
      <span className="absolute top-[34%] left-[8%] block h-[13%] w-[60%] rounded-full" style={{ background: palette.ink }} />
      <span className="absolute bottom-[12%] left-[8%] block h-[24%] w-[38%] rounded-sm" style={{ background: palette.surface }} />
      <span className="absolute right-[8%] bottom-[12%] block h-[24%] w-[38%] rounded-sm" style={{ background: palette.secondary }} />
    </span>
  );
}
