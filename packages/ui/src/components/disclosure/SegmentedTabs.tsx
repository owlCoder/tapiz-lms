import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { BaseProps } from "../../types";

export interface SegmentedTabItem {
  id: string;
  label: ReactNode;
  /** Every tab carries an icon beside its text. */
  icon: ReactNode;
  badge?: ReactNode;
}

export interface SegmentedTabsProps extends BaseProps {
  items: SegmentedTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  size?: "xs" | "sm" | "md";
  buttonClassName?: string;
  /** Only the icons show; each label is still read out. */
  iconOnly?: boolean;
}

const sizeClasses = {
  xs: "h-8 gap-1.5! px-2 py-0 text-xs",
  sm: "h-9 px-3 py-0 text-xs",
  md: "h-10 px-4 py-0 text-sm",
} as const;

export function SegmentedTabs({
  items,
  activeId,
  onChange,
  size = "sm",
  className = "",
  buttonClassName = "",
  iconOnly = false,
}: SegmentedTabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, top: 0, width: 0, height: 0 });

  useLayoutEffect(() => {
    const update = () => {
      const activeIndex = items.findIndex((item) => item.id === activeId);
      const activeNode = refs.current[activeIndex];
      if (!activeNode) return;
      setIndicator({
        left: activeNode.offsetLeft,
        top: activeNode.offsetTop,
        width: activeNode.offsetWidth,
        height: activeNode.offsetHeight,
      });
      // On a phone the tabs are one scrolling line: keep the chosen one in view.
      const line = containerRef.current;
      if (line && line.scrollWidth > line.clientWidth) {
        line.scrollLeft = activeNode.offsetLeft - (line.clientWidth - activeNode.offsetWidth) / 2;
      }
    };
    update();
    // Tabs wrap onto a second row on narrow screens: follow the active tab's row, and re-measure on reflow.
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeId, items]);

  return (
    <div
      ref={containerRef}
      data-help="tabs"
      className={`relative inline-flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-xl bg-(--tapiz-bg-surface-muted) p-0.75 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-lg bg-(--tapiz-bg-surface) shadow-xs dark:bg-ink-100 dark:shadow-none transition-[left,top,width,height] duration-400 ease-editorial motion-reduce:transition-none"
        style={{ left: indicator.left, top: indicator.top, width: indicator.width, height: indicator.height }}
      />
      {items.map((item, index) => {
        const active = item.id === activeId;

        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={`group relative z-10 inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border font-semibold transition-[color,border-color,background-color,box-shadow] duration-300 ease-editorial ${sizeClasses[size]} ${
              active
                ? "border-transparent bg-transparent text-txt-1"
                : "border-transparent text-txt-3 hover:text-txt-1"
            } ${buttonClassName}`}
          >
            {item.icon ? (
              <span
                className={
                  active
                    ? "text-txt-1"
                    : "text-txt-4 transition-colors duration-200 group-hover:text-txt-1"
                }
              >
                {item.icon}
              </span>
            ) : null}
            {/* A visually hidden label must not take a gap, or the icon sits off centre. */}
            <span className={iconOnly ? "sr-only" : "flex items-center gap-2.5"}>{item.label}</span>
            {item.badge ? (
              <span
                className={`inline-flex min-w-7 items-center justify-center rounded-full border px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                  active
                    ? "border-transparent bg-(--tapiz-accent) text-(--tapiz-on-accent)"
                    : "border-(--tapiz-card-border) bg-(--tapiz-bg-surface) text-txt-3"
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
