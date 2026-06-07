import { Link } from "react-router-dom";
import { FileText } from "@tapizlabs/ui";
import type { NavbarItem, NavbarTranslationFn } from "../types";
import { ProductDropdown } from "./ProductDropdown";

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
        {t("navbar.newsroom")}
      </Link>
    </nav>
  );
}
