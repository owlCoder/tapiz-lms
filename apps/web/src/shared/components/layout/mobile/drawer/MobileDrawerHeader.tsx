import { UserInitialsAvatar } from "../../avatar/UserInitialsAvatar";
import type { UserNavBarInfo } from "../../../../../types/UserNavBarInfo";

interface MobileDrawerHeaderProps {
  user: UserNavBarInfo | null;
  roleLabel: string;
  onClose: () => void;
}

export function MobileDrawerHeader({ user, roleLabel, onClose }: MobileDrawerHeaderProps) {
  return (
    <div className="relative mb-2 flex items-center gap-3 border-b border-border px-4 py-3">
      <button
        onClick={onClose}
        className="absolute right-3 top-3 grid h-8 w-8 place-items-center text-txt-3 transition-colors hover:text-txt-1"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="lg" />
      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold text-txt-1">
          {user?.firstName} {user?.lastName}
        </p>
        <span className="inline-flex items-center border border-primary-300 px-2 py-0.5 font-mono text-[10px] tracking-widest text-primary-300 uppercase">
          {roleLabel}
        </span>
        {(user?.facultyName || user?.facultyShortName) && (
          <div className="mt-1 flex flex-col gap-0.5">
            <span className="inline-flex self-start border border-border px-1.5 py-px font-mono text-[9px] tracking-[.12em] text-txt-3 uppercase">
              {user.facultyName ?? user.facultyShortName}
            </span>
            {(user.universityName || user.universityShortName) && (
              <span className="inline-flex self-start border border-border px-1.5 py-px font-mono text-[9px] tracking-[.12em] text-txt-4 uppercase">
                {user.universityName ?? user.universityShortName}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
