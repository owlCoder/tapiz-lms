import { UserInitialsAvatar } from "../../avatar/UserInitialsAvatar";
import type { UserNavBarInfo } from "../../../../../types/UserNavBarInfo";

interface MobileDrawerHeaderProps {
  user: UserNavBarInfo | null;
  roleLabel: string;
  closeLabel: string;
  onClose: () => void;
}

export function MobileDrawerHeader({ user, roleLabel, closeLabel, onClose }: MobileDrawerHeaderProps) {
  const place = [user?.facultyShortName ?? user?.facultyName, user?.universityShortName ?? user?.universityName]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="relative flex items-center gap-2.5 border-b border-border/60 px-4 py-3">
      <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-txt-1">
          {user?.firstName} {user?.lastName}
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="shrink-0 whitespace-nowrap rounded-full border border-primary-300/25 bg-primary-300/8 px-1.5 py-px text-[10px] font-semibold text-primary-300">
            {roleLabel}
          </span>
          {place && (
            <p className="truncate text-[11px] font-medium text-primary-300">
              {place}
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={closeLabel}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-txt-3 transition-colors hover:bg-ink-300/60 hover:text-txt-1"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
