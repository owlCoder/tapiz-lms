import { Link } from "react-router-dom";
import type { NavItem } from "../../../../../types/NavItem";
import { MobileNavIcon } from "./MobileNavIcon";

interface MobileDrawerLinkProps {
  item: NavItem;
  pathname: string;
  onSelect: () => void;
}

/** One destination in the phone menu; all of them look and measure the same. */
export function MobileDrawerLink({ item, pathname, onSelect }: MobileDrawerLinkProps) {
  const disabled = !!item.disabled;
  const active = !disabled && pathname === item.to;
  const className = `flex min-h-12 items-center gap-2.5 rounded-xl border px-3 py-2 transition-colors ${
    disabled
      ? "cursor-not-allowed border-border/55 text-txt-4 opacity-50"
      : active
        ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1"
        : "border-(--tapiz-card-border) bg-(--tapiz-card-bg) text-txt-2 hover:text-txt-1"
  }`;
  const content = (
    <>
      <MobileNavIcon icon={item.icon} locked={disabled} sizeClassName="h-4.5 w-4.5 shrink-0 [&_svg]:h-4.5 [&_svg]:w-4.5" active={active} />
      <span className="min-w-0 text-xs font-semibold leading-tight">{item.label}</span>
    </>
  );

  if (disabled) {
    return <span aria-disabled="true" className={className}>{content}</span>;
  }
  return (
    <Link to={item.to} onClick={onSelect} aria-current={active ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
}
