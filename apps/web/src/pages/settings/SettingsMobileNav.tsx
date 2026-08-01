import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "@tapizlabs/ui";

interface MobileNavItem<T extends string> {
  id: T;
  label: string;
  icon: ReactNode;
}

export function SettingsMobileNav<T extends string>({
  activeId,
  label,
  items,
  onChange,
}: {
  activeId: T;
  label: string;
  items: MobileNavItem<T>[];
  onChange: (id: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(0, items.findIndex((item) => item.id === activeId));
  const active = items[activeIndex];

  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [open]);

  useEffect(() => {
    if (open) buttonRefs.current[activeIndex]?.focus();
  }, [activeIndex, open]);

  const moveFocus = (from: number, direction: 1 | -1) => {
    const next = (from + direction + items.length) % items.length;
    buttonRefs.current[next]?.focus();
  };
  const closeAndRestoreFocus = () => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  return (
    <div ref={rootRef} className="relative">
      <span id="settings-mobile-nav-label" className="sr-only">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-controls="settings-mobile-nav-menu"
        aria-label={`${label}: ${active?.label ?? ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-border/55 bg-ink-000/72 px-3.5 text-left text-sm font-semibold text-txt-1 shadow-[0_6px_24px_color-mix(in_srgb,var(--color-ink-000)_18%,transparent)] outline-none transition-[border-color,background-color,box-shadow,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-primary-300/25 hover:bg-ink-000/90 focus-visible:ring-2 focus-visible:ring-primary-300/55 active:scale-[0.99] motion-reduce:transition-none"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-300/10 text-primary-300">
          {active?.icon}
        </span>
        <span className="min-w-0 flex-1 truncate">{active?.label}</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-txt-3 transition-transform duration-250 ease-out motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        id="settings-mobile-nav-menu"
        aria-hidden={!open}
        inert={!open}
        className={`absolute inset-x-0 top-full z-50 mt-2 origin-top overflow-hidden rounded-2xl border border-border/55 bg-ink-000/96 p-1.5 shadow-2xl backdrop-blur-xl transition-[opacity,transform,visibility] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          open
            ? "visible translate-y-0 scale-100 opacity-100"
            : "invisible pointer-events-none -translate-y-1.5 scale-[0.985] opacity-0"
        }`}
      >
        <div role="menu" aria-labelledby="settings-mobile-nav-label" className="grid gap-1">
          {items.map((item, index) => {
            const selected = item.id === activeId;
            return (
              <button
                key={item.id}
                ref={(node) => { buttonRefs.current[index] = node; }}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                tabIndex={open ? 0 : -1}
                onClick={() => {
                  onChange(item.id);
                  closeAndRestoreFocus();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    closeAndRestoreFocus();
                  } else if (event.key === "ArrowDown") {
                    event.preventDefault();
                    moveFocus(index, 1);
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    moveFocus(index, -1);
                  }
                }}
                className={`group flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-semibold outline-none transition-[background-color,color,transform] duration-200 motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-300/55 active:scale-[0.99] ${
                  selected
                    ? "bg-primary-300/10 text-primary-300"
                    : "text-txt-2 hover:bg-ink-100 hover:text-txt-1"
                }`}
              >
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg transition-transform duration-200 group-hover:-translate-y-px motion-reduce:transition-none ${selected ? "bg-primary-300/12" : "bg-ink-100 text-txt-3"}`}>
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {selected ? <Check size={15} className="shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
