import { Link } from "react-router-dom";
import { Lock, Wrench } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { NavItem } from "../../../../types/NavItem";
import { usePlan } from "../../../../features/plan";
import { NavPinButton } from "../../../../features/personalization";

/** One destination, either a tab of its own or a row of a menu. */
export function NavLinkItem({ item, active, variant }: { item: NavItem; active: boolean; variant: "tab" | "menu" }) {
  const { t } = useTranslation("misc");
  const { hasFeature } = usePlan();
  const disabled = !!item.disabled;
  const locked = !disabled && !!(item.requiredFeature && !hasFeature(item.requiredFeature));
  const className = `${variant === "tab" ? "app-tab" : "app-menu-item"} ${active ? "is-active" : ""} ${disabled || locked ? "is-muted" : ""}`;
  const content = (
    <>
      <span className="app-nav-icon" aria-hidden="true">{item.icon}</span>
      <span className="truncate">{item.label}</span>
      {disabled && <Wrench size={12} />}
      {locked && <Lock size={12} />}
    </>
  );

  if (disabled) {
    return <span aria-disabled="true" title={t("featureUnavailable.tooltip")} className={className}>{content}</span>;
  }
  const link = item.external ? (
    <a href={item.to} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
  ) : (
    <Link to={item.to} aria-current={active ? "page" : undefined} className={className}>{content}</Link>
  );
  if (variant === "tab" || item.external) return link;
  return (
    <div className="group/pin relative">
      {link}
      <NavPinButton to={item.to} label={item.label} />
    </div>
  );
}
