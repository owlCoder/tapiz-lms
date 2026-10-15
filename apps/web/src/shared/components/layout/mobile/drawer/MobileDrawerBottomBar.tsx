import { Link } from "react-router-dom";
import type { NavItem } from "../../../../../types/NavItem";
import { usePlan } from "../../../../../features/plan";
import { MobileNavIcon } from "./MobileNavIcon";

interface MobileDrawerBottomBarProps {
  primaryItems: NavItem[];
  pathname: string;
  moreLabel: string;
  onClose: () => void;
  onMoreOpen: () => void;
}

const SLOT_CLASS = "flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors";

/**
 * Phone bottom navigation. Regular items sit in equal columns; an item flagged `mobileFeatured`
 * (the role's most frequent action, e.g. a student's QR scan) is lifted above the bar as a large
 * accent disc so it stays one thumb-tap away on every screen.
 */
export function MobileDrawerBottomBar({
  primaryItems,
  pathname,
  moreLabel,
  onClose,
  onMoreOpen,
}: MobileDrawerBottomBarProps) {
  const { hasFeature } = usePlan();
  return (
    <div className="mobile-nav-bar pointer-events-none fixed bottom-0 left-0 right-0 z-40 px-3 pb-[env(safe-area-inset-bottom)] sm:hidden">
      <nav
        className="pointer-events-auto mb-3 grid items-end rounded-2xl border border-border/60 bg-ink-200/90 px-1.5 py-1 shadow-lg backdrop-blur-lg"
        style={{ gridTemplateColumns: `repeat(${primaryItems.length + 1}, minmax(0, 1fr))` }}
      >
        {primaryItems.map((item) => {
          const disabled = !!item.disabled;
          const active = !disabled && pathname === item.to;
          const locked = !disabled && !!(item.requiredFeature && !hasFeature(item.requiredFeature));

          if (item.mobileFeatured && !disabled && !locked) {
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                aria-current={active ? "page" : undefined}
                className="flex min-w-0 flex-col items-center gap-1 pb-1"
              >
                <span
                  className={`-mt-7 grid size-15 place-items-center rounded-full text-ink-200 shadow-lg ring-4 ring-ink-100 transition-transform active:scale-95 [&_svg]:size-6.5 ${
                    active ? "bg-txt-1" : "bg-primary-300"
                  }`}
                >
                  {item.icon}
                </span>
                <span className="max-w-full truncate text-2xs font-semibold text-txt-1">{item.mobileLabel ?? item.label}</span>
              </Link>
            );
          }

          const className = `${SLOT_CLASS} ${
            disabled
              ? "cursor-not-allowed text-txt-4 opacity-50"
              : active
                ? "text-primary-300"
                : locked
                  ? "text-txt-3 opacity-70"
                  : "text-txt-3 hover:text-txt-1"
          }`;
          const content = (
            <>
              <MobileNavIcon
                icon={item.icon}
                locked={locked || disabled}
                sizeClassName="h-5.5 w-5.5 [&_svg]:h-5.5 [&_svg]:w-5.5"
                active={active}
              />
              <span className={`max-w-full truncate text-2xs ${active ? "font-semibold" : "font-medium"}`}>{item.mobileLabel ?? item.label}</span>
            </>
          );

          if (disabled) {
            return (
              <span key={item.to} aria-disabled="true" className={className}>
                {content}
              </span>
            );
          }

          return (
            <Link key={item.to} to={item.to} onClick={onClose} aria-current={active ? "page" : undefined} className={className}>
              {content}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMoreOpen}
          className={`${SLOT_CLASS} text-txt-3 hover:text-txt-1`}
        >
          <span className="flex h-5.5 w-5.5 items-center justify-center">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </span>
          <span className="text-2xs font-medium">{moreLabel}</span>
        </button>
      </nav>
    </div>
  );
}
