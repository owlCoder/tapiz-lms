import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ChevronDown } from "@tapizlabs/ui";
import type { NavItem } from "../../../../types/NavItem";
import { NavLinkItem } from "./NavLinkItem";
import { useDisclosure } from "./useDisclosure";

interface NavMenuProps {
  label: string;
  icon: ReactNode;
  items: NavItem[];
  activeTo?: string;
  /** Icon only; the label stays as the accessible name. */
  compact?: boolean;
}

/** A tab that opens its pages, in named columns when the group has sections. */
export function NavMenu({ label, icon, items, activeTo, compact = false }: NavMenuProps) {
  const { open, toggle, rootRef, buttonRef } = useDisclosure();
  const panelRef = useRef<HTMLDivElement>(null);
  const sections = [...new Set(items.map((item) => item.section ?? ""))];
  const active = items.some((item) => item.to === activeTo);
  const waiting = items.reduce((sum, item) => sum + (item.badge ?? 0), 0);
  // A menu near the right edge opens towards the left instead of leaving the window.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    panel.style.left = "0px";
    const overflow = panel.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
    if (overflow > 0) panel.style.left = `${-overflow}px`;
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={compact ? label : undefined}
        title={label}
        onClick={toggle}
        className={`app-tab ${active ? "is-active" : ""}`}
      >
        <span className="app-nav-icon" aria-hidden="true">{icon}</span>
        {!compact && <span className="app-tab-label">{label}</span>}
        {waiting > 0 && <span className="app-nav-count">{waiting > 99 ? "99+" : waiting}</span>}
        <ChevronDown size={14} className={`app-tab-arrow transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div ref={panelRef} className="app-menu">
          {sections.map((section) => (
            <div key={section} role="group" aria-label={section || label} className="flex w-56 flex-col gap-1 [&+&]:border-l [&+&]:border-border [&+&]:pl-1.5">
              {section && <p className="px-3 pb-0.5 pt-1 text-3xs font-bold uppercase tracking-wider text-txt-3">{section}</p>}
              {items.filter((item) => (item.section ?? "") === section).map((item) => <NavLinkItem key={item.to} item={item} variant="menu" active={item.to === activeTo} />)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
