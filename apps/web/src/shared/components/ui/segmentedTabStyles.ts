type SegmentedTabSize = "sm" | "md";

interface SegmentedTabButtonOptions {
  active: boolean;
  size?: SegmentedTabSize;
}

const SIZE_CLASSES: Record<SegmentedTabSize, string> = {
  sm: "rounded-[8px] px-3 py-1 text-xs",
  md: "rounded-[8px] px-4 py-1 text-sm",
};

export const segmentedTabContainerClass =
  "inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-[11px] border border-border bg-ink-300 px-1.5 py-1";

export function segmentedTabButtonClass({
  active,
  size = "md",
}: SegmentedTabButtonOptions) {
  return [
    "group inline-flex items-center gap-2 border font-medium transition-[color,border-color,background-color,box-shadow,transform] duration-200 ease-out",
    SIZE_CLASSES[size],
    active
      ? "border-primary-300/50 bg-transparent text-primary-300"
      : "border-transparent text-txt-3 hover:border-border-hi hover:bg-ink-200 hover:text-txt-1",
  ].join(" ");
}

export function segmentedTabIconClass(
  active: boolean,
  inactiveClassName = "text-txt-4 transition-colors duration-200 group-hover:text-txt-2",
) {
  return active ? "text-primary-300" : inactiveClassName;
}

export function segmentedTabBadgeClass(active: boolean) {
  return active
    ? "border-primary-300/30 bg-primary-300/14 text-primary-300"
    : "border-border bg-ink-200 text-txt-3";
}
