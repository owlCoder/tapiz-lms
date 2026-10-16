import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Lock, Wrench } from "@tapizlabs/ui";
import type { NavItem } from "../../../../types/NavItem";
import { usePlan } from "../../../../features/plan";
import { NavPinButton } from "../../../../features/personalization";

interface DesktopSidebarNavItemProps {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
  /** Show the pin toggle on hover (expanded sidebar only). */
  pinnable?: boolean;
}

const itemClassName = (active: boolean, collapsed: boolean, locked: boolean, disabled: boolean) =>
  `group relative mx-2.5 mb-1 flex min-h-10 items-center gap-2.5 rounded-xl border py-1.5 text-sm no-underline transition-[background-color,border-color,color,box-shadow,transform] duration-150 ${
    disabled
      ? "cursor-not-allowed border-transparent font-medium text-txt-4 opacity-50"
      : active
        ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) font-semibold text-txt-1"
        : locked
          ? "border-transparent font-medium text-txt-4 opacity-70 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-2"
          : "border-transparent font-medium text-txt-2 hover:border-border/45 hover:bg-ink-300/55 hover:text-txt-1"
  } ${collapsed ? "justify-center px-0" : "px-2"}`;

export function DesktopSidebarNavItem({ item, collapsed, active, pinnable = true }: DesktopSidebarNavItemProps) {
  const { t } = useTranslation("misc");
  const { hasFeature } = usePlan();
  const disabled = !!item.disabled;
  const locked = !disabled && !!(item.requiredFeature && !hasFeature(item.requiredFeature));

  const content = (
    <>
      <span
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
          disabled
            ? "text-txt-4"
            : active
              ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
              : locked
                ? "text-txt-4"
                : "text-txt-3 group-hover:bg-ink-100/60 group-hover:text-txt-1"
        }`}
      >
        {item.icon}
      </span>
      {!collapsed && <span className="min-w-0 truncate pr-6">{item.label}</span>}
      {!collapsed && disabled && (
        <span className="ml-auto inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
          <Wrench size={12} />
        </span>
      )}
      {!collapsed && locked && (
        <span className="ml-auto inline-flex h-4 w-4 shrink-0 items-center justify-center text-txt-4">
          <Lock size={12} />
        </span>
      )}
      {!collapsed && active && !locked && !disabled && (
        <span className="ml-auto h-4 w-1 shrink-0 rounded-full bg-txt-1 transition-opacity group-hover/pin:opacity-0" />
      )}
    </>
  );

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        data-nav-item
        title={t("featureUnavailable.tooltip")}
        className={itemClassName(false, collapsed, false, true)}
      >
        {content}
      </span>
    );
  }

  if (item.external) {
    return (
      <a
        href={item.to}
        target="_blank"
        rel="noopener noreferrer"
        data-nav-item
        title={collapsed ? item.label : undefined}
        className={itemClassName(false, collapsed, locked, false)}
      >
        {content}
      </a>
    );
  }

  const link = (
    <Link
      data-nav-item
      to={item.to}
      title={collapsed ? item.label : undefined}
      className={itemClassName(active, collapsed, locked, false)}
    >
      {content}
    </Link>
  );
  if (collapsed || !pinnable) return link;
  return (
    <div className="group/pin relative">
      {link}
      <NavPinButton to={item.to} label={item.label} className="right-4" />
    </div>
  );
}
