import { Link } from "react-router-dom";
import { LockIcon } from "@tapizlabs/ui";
import type { NavItem } from "../../../../../types/NavItem";
import { usePlan } from "../../../../../features/plan";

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
    <div className="mobile-nav-bar fixed bottom-0 left-0 right-0 z-40 border-t shadow-lg backdrop-blur-lg sm:hidden pb-safe">
      <div className="flex items-center justify-around px-2 py-2">
        {primaryItems.map((item) => {
          const active = pathname === item.to;
          const locked = !!(item.requiredFeature && !hasFeature(item.requiredFeature));
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1 transition-all ${
                active
                  ? "text-primary-600 drop-shadow-sm"
                  : locked
                    ? "text-gray-500 opacity-70 hover:text-gray-600"
                    : "text-gray-700 hover:text-primary-500"
              }`}
            >
              <span className="relative flex items-center justify-center [&_svg]:h-7 [&_svg]:w-7">
                {item.icon}
                {locked && (
                  <span className="absolute -right-1 -top-0.5 text-current">
                    <LockIcon size={10} />
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        <button
          onClick={onMoreOpen}
          className="flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-gray-700 transition-colors hover:text-primary-500"
        >
          <span className="flex h-7 w-7 items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="5" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="12" cy="19" r="1.8" />
            </svg>
          </span>
          <span className="text-[11px] font-medium">{moreLabel}</span>
        </button>
      </div>
    </div>
  );
}
