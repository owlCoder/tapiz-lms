type SegmentedTabSize = "sm" | "md";

interface SegmentedTabButtonOptions {
  active: boolean;
  size?: SegmentedTabSize;
  /** True when a sliding indicator paints the active fill behind the button (SegmentedTabs). */
  withIndicator?: boolean;
}

const SIZE_CLASSES: Record<SegmentedTabSize, string> = {
  sm: "rounded-lg px-3 py-1 text-xs",
  md: "rounded-lg px-2 py-1 text-sm sm:px-4",
};

export const segmentedTabContainerClass =
  "inline-flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-xl bg-(--tapiz-bg-surface-muted) p-0.75 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none]";

export function segmentedTabButtonClass({
  active,
  size = "md",
  withIndicator = false,
}: SegmentedTabButtonOptions) {
  return [
    "group inline-flex shrink-0 items-center gap-2 whitespace-nowrap border font-semibold transition-[color,border-color,background-color,box-shadow,transform] duration-300 ease-editorial",
    SIZE_CLASSES[size],
    active
      ? `border-transparent text-txt-1 ${withIndicator ? "bg-transparent" : "bg-(--tapiz-bg-surface) shadow-xs dark:bg-ink-100 dark:shadow-none"}`
      : "border-transparent text-txt-3 hover:text-txt-1",
  ].join(" ");
}

export function segmentedTabIconClass(
  active: boolean,
  inactiveClassName = "text-txt-4 transition-colors duration-200 group-hover:text-txt-2",
) {
  return active ? "text-txt-1" : inactiveClassName;
}

export function segmentedTabBadgeClass(active: boolean) {
  return active
    ? "border-transparent bg-(--tapiz-accent) text-(--tapiz-on-accent)"
    : "border-(--tapiz-card-border) bg-(--tapiz-bg-surface) text-txt-3";
}
