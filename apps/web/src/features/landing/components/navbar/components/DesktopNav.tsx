import { Link } from "react-router-dom";
import { ChevronDown, FileText } from "../../../../../shared/components/icons";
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
    <div
      className="relative"
      ref={dropdownRef}
      onMouseEnter={() => onOpenChange(true)}
      onMouseLeave={() => onOpenChange(false)}
    >
      <button
        className="flex items-center gap-1.5 border-0 bg-transparent px-3.5 py-2 text-sm text-txt-3 transition-colors duration-150 hover:text-txt-1"
        onClick={() => onOpenChange(!open)}
      >
        {t("navbar.product")}
        <ChevronDown size={11} className="transition-transform duration-200" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>

      <div className="absolute left-1/2 top-full w-72 -translate-x-1/2 pt-2" style={{ pointerEvents: open ? "auto" : "none" }}>
        <div
          className="origin-top overflow-hidden border border-border bg-ink-200 shadow-[0_16px_48px_-8px_rgba(0,0,0,0.45)] transition-all duration-200"
          style={{ opacity: open ? 1 : 0, transform: open ? "scaleY(1) translateY(0)" : "scaleY(0.92) translateY(-6px)" }}
        >
          <div className="h-px w-full bg-[linear-gradient(90deg,transparent,var(--color-primary-300),transparent)]" />
          <div className="p-2">
            {items.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => onOpenChange(false)}
                className="group flex items-start gap-3 px-3 py-2.5 text-txt-2 transition-colors hover:bg-ink-300"
              >
                <span className="mt-0.5 shrink-0 text-primary-300 opacity-60 transition-opacity group-hover:opacity-100">{item.icon}</span>
                <div>
                  <div className="mb-1 text-sm font-semibold leading-none text-txt-1">{item.label}</div>
                  <div className="text-[11px] text-txt-4">{item.desc}</div>
                </div>
              </a>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-border bg-ink-300 px-5 py-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-txt-4">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-good" />{t("common.beta")}
            </span>
            <a href="#pricing" onClick={() => onOpenChange(false)} className="text-[11px] font-semibold text-primary-300 hover:underline">
              {t("navbar.viewPlans")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

type DesktopNavProps = {
  productItems: NavbarItem[];
  navigationItems: NavbarItem[];
  productOpen: boolean;
  t: NavbarTranslationFn;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  onProductOpenChange: (open: boolean) => void;
};

export function DesktopNav({ productItems, navigationItems, productOpen, t, dropdownRef, onProductOpenChange }: DesktopNavProps) {
  return (
    <nav className="hidden items-center gap-0.5 md:flex">
      <ProductDropdown
        items={productItems}
        open={productOpen}
        t={t}
        dropdownRef={dropdownRef}
        onOpenChange={onProductOpenChange}
      />
      {navigationItems.map((item) => (
        <a
          key={item.href}
          href={item.href}
          {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="flex items-center gap-1.5 px-3.5 py-2 text-sm text-txt-3 transition-colors duration-150 hover:text-txt-1"
        >
          <span className="opacity-60">{item.icon}</span>
          {item.label}
        </a>
      ))}
      <Link to="/news" className="flex items-center gap-1.5 px-3.5 py-2 text-sm text-txt-3 transition-colors duration-150 hover:text-txt-1">
        <span className="opacity-60"><FileText size={14} /></span>
        Newsroom
      </Link>
    </nav>
  );
}
