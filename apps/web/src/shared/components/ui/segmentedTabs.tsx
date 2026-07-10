import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  segmentedTabBadgeClass,
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "./segmentedTabStyles";

export interface SegmentedTabItem<T extends string> {
  id: T;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
}

interface SegmentedTabsProps<T extends string> {
  items: SegmentedTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  className?: string;
  buttonClassName?: string;
}

export function SegmentedTabs<T extends string>({
  items,
  activeId,
  onChange,
  className = "",
  buttonClassName = "",
}: SegmentedTabsProps<T>) {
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
    };
    update();
    // Re-measure when the container reflows (tabs wrap to a new row on narrow screens).
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [activeId, items]);

  return (
    <div ref={containerRef} className={`${segmentedTabContainerClass} relative ${className}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute rounded-md border border-primary-300/50 bg-primary-300/12 shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-primary-300)_10%,transparent)] transition-[left,top,width,height] duration-300 ease-out"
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
            onClick={() => onChange(item.id)}
            className={`${segmentedTabButtonClass({ active })} relative z-10 ${buttonClassName}`}
          >
            {item.icon ? (
              <span className={segmentedTabIconClass(active)}>{item.icon}</span>
            ) : null}
            <span className="flex items-center gap-2.5">{item.label}</span>
            {item.badge ? (
              <span
                className={`inline-flex min-w-7 items-center justify-center rounded-md border px-1.5 py-0.5 text-xs font-semibold tabular-nums ${segmentedTabBadgeClass(active)}`}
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
