import { ChevronDown } from "@tapizlabs/ui";
import type { NavbarItem, NavbarTranslationFn } from "../types";

type ProductDropdownProps = {
  items: NavbarItem[];
  open: boolean;
  t: NavbarTranslationFn;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  onOpenChange: (open: boolean) => void;
};

export function ProductDropdown({ items, open, t, dropdownRef, onOpenChange }: ProductDropdownProps) {
  return (
    <div className="relative" ref={dropdownRef} onMouseEnter={() => onOpenChange(true)} onMouseLeave={() => onOpenChange(false)}>
      <button
        className="flex items-center gap-1.5 border-0 bg-transparent px-3.5 py-2 text-sm text-[color:var(--landing-muted)] transition-colors duration-150 hover:text-[color:var(--landing-text)]"
        onClick={() => onOpenChange(!open)}
        type="button"
      >
        {t("navbar.product")}
        <ChevronDown size={11} className="transition-transform duration-200" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>

      <div className="absolute left-1/2 top-full w-72 -translate-x-1/2 pt-2" style={{ pointerEvents: open ? "auto" : "none" }}>
        <div
          className="origin-top overflow-hidden border border-[color:var(--landing-border-strong)] bg-[color:var(--landing-surface-strong)] transition-all duration-200"
          style={{ opacity: open ? 1 : 0, transform: open ? "scaleY(1) translateY(0)" : "scaleY(0.92) translateY(-6px)" }}
        >
          <div className="h-px w-full bg-[linear-gradient(90deg,transparent,var(--landing-accent),transparent)]" />
          <div className="p-2">
            {items.map((item) => (
              <a key={item.label} href={item.href} onClick={() => onOpenChange(false)} className="group flex items-start gap-3 border border-transparent px-3 py-2.5 text-[color:var(--landing-muted)] transition-colors hover:border-[color:var(--landing-border)] hover:bg-[color:var(--landing-surface)]">
                <span className="mt-0.5 shrink-0 text-[color:var(--landing-accent)] opacity-70 transition-opacity group-hover:opacity-100">{item.icon}</span>
                <div>
                  <div className="mb-1 text-sm font-semibold leading-none text-[color:var(--landing-text)]">{item.label}</div>
                  <div className="text-[11px] text-[color:var(--landing-subtle)]">{item.desc}</div>
                </div>
              </a>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] px-5 py-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-[color:var(--landing-subtle)]">
              <span className="h-1.5 w-1.5 bg-[color:var(--color-good)]" />{t("common.available")}
            </span>
            <a href="#pricing" onClick={() => onOpenChange(false)} className="text-[11px] font-semibold text-[color:var(--landing-accent)] hover:underline">
              {t("navbar.viewPlans")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
