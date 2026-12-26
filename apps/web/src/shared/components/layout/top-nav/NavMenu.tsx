import type { ReactNode } from "react";
import { ChevronDown } from "@tapizlabs/ui";
import type { NavItem } from "../../../../types/NavItem";
import { NavLinkItem } from "./NavLinkItem";
import { useDisclosure } from "./useDisclosure";

/** A tab that opens a group of destinations. */
export function NavMenu({ label, icon, items, activeTo }: { label: string; icon: ReactNode; items: NavItem[]; activeTo?: string }) {
  const { open, toggle, rootRef, buttonRef } = useDisclosure();
  const active = items.some((item) => item.to === activeTo);

  return (
    <div ref={rootRef} className="relative">
      <button ref={buttonRef} type="button" aria-expanded={open} onClick={toggle} className={`app-tab ${active ? "is-active" : ""}`}>
        <span className="app-nav-icon" aria-hidden="true">{icon}</span>
        <span>{label}</span>
        <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="app-menu left-0">
          {items.map((item) => (
            <NavLinkItem key={item.to} item={item} variant="menu" active={item.to === activeTo} />
          ))}
        </div>
      )}
    </div>
  );
}
