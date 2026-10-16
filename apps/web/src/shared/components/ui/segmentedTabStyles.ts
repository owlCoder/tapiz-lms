type SegmentedTabSize = "sm" | "md";

interface SegmentedTabButtonOptions {
  active: boolean;
  size?: SegmentedTabSize;
  /** True when a sliding indicator paints the active fill behind the button (SegmentedTabs). */
  withIndicator?: boolean;
}

const SIZE_CLASSES: Record<SegmentedTabSize, string> = {
  sm: "rounded-lg px-3 py-1 text-xs",
  md: "rounded-lg px-4 py-1 text-sm",
};

export const segmentedTabContainerClass =
  "inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-(--tapiz-card-border) bg-(--tapiz-bg-surface-muted) p-1";

export function segmentedTabButtonClass({
  active,
  size = "md",
  withIndicator = false,
}: SegmentedTabButtonOptions) {
  return [
    "group inline-flex items-center gap-2 border font-medium transition-[color,border-color,background-color,box-shadow,transform] duration-300 ease-editorial",
    SIZE_CLASSES[size],
    active
      ? `border-transparent text-(--tapiz-icon-tile-fg) ${withIndicator ? "bg-transparent" : "bg-(--tapiz-icon-tile-bg) shadow-(--tapiz-card-shadow)"}`
      : "border-transparent text-txt-3 hover:bg-(--tapiz-bg-surface) hover:text-txt-1",
  ].join(" ");
}

export function segmentedTabIconClass(
  active: boolean,
  inactiveClassName = "text-txt-4 transition-colors duration-200 group-hover:text-txt-2",
) {
  return active ? "text-(--tapiz-icon-tile-fg)" : inactiveClassName;
}

export function segmentedTabBadgeClass(active: boolean) {
  return active
    ? "border-transparent bg-(--tapiz-icon-tile-fg)/15 text-(--tapiz-icon-tile-fg)"
    : "border-(--tapiz-card-border) bg-(--tapiz-bg-surface) text-txt-3";
}
