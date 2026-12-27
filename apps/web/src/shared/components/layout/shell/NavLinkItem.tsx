import { Link } from "react-router-dom";
import { Wrench } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { NavItem } from "../../../../types/NavItem";
import { NavPinButton } from "../../../../features/personalization";

/** One destination: a tab of the top bar or a row of a menu. Menu rows offer the pin toggle. */
export function NavLinkItem({ item, active, variant }: { item: NavItem; active: boolean; variant: "tab" | "menu" }) {
  const { t } = useTranslation("misc");
  const disabled = !!item.disabled;
  const className = `${variant === "tab" ? "app-tab" : "app-menu-item"} ${variant === "tab" && item.iconOnly ? "is-icon-only" : ""} ${active ? "is-active" : ""} ${disabled ? "is-muted" : ""}`;
  const content = (
    <>
      <span className="app-nav-icon" aria-hidden="true">{item.icon}</span>
      <span className={variant === "tab" ? "app-tab-label" : "truncate"}>{item.label}</span>
      {disabled && <Wrench size={12} />}
      {!!item.badge && <span className="app-nav-count">{item.badge > 99 ? "99+" : item.badge}</span>}
    </>
  );

  if (disabled) {
    return <span aria-disabled="true" title={t("featureUnavailable.tooltip")} className={className}>{content}</span>;
  }
  if (item.external) {
    return <a href={item.to} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>;
  }
  const link = <Link to={item.to} title={variant === "tab" ? item.label : undefined} aria-current={active ? "page" : undefined} className={className}>{content}</Link>;
  if (variant === "tab") return link;
  return (
    <div className="group/pin relative">
      {link}
      <NavPinButton to={item.to} label={item.label} />
    </div>
  );
}
