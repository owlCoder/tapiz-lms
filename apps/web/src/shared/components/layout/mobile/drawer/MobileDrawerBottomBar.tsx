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
      <div className="pointer-events-auto mb-3 flex items-center justify-around rounded-2xl border border-border/60 px-3 py-1 shadow-lg backdrop-blur-lg">
        {primaryItems.map((item) => {
          const disabled = !!item.disabled;
          const active = !disabled && pathname === item.to;
          const locked = !disabled && !!(item.requiredFeature && !hasFeature(item.requiredFeature));
          const className = `flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 transition-all ${
            disabled
              ? "cursor-not-allowed text-txt-4 opacity-50"
              : active
                ? "text-primary-300 drop-shadow-sm"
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
              <span className="text-3xs font-medium">{item.label}</span>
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
            <Link key={item.to} to={item.to} onClick={onClose} className={className}>
              {content}
            </Link>
          );
        })}
        <button
          onClick={onMoreOpen}
          className="flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-txt-3 transition-colors hover:text-txt-1"
        >
          <span className="flex h-5.5 w-5.5 items-center justify-center">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </span>
          <span className="text-3xs font-medium">{moreLabel}</span>
        </button>
      </div>
    </div>
  );
}
