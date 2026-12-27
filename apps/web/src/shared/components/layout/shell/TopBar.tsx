import { useRef } from "react";
import { Link } from "react-router-dom";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import type { NavEntry } from "../../../../types/NavItem";
import { HelpButton } from "../../../../features/help";
import { LmsMark } from "../../ui/LmsMark";
import { NotificationBell } from "../../ui/feedback/NotificationBell";
import { AccountMenu, type AccountActions } from "./AccountMenu";
import { PinnedMenu } from "./PinnedMenu";
import { SearchButton } from "./SearchButton";
import { FacultySwitcher } from "./FacultySwitcher";
import { SubjectSwitcher } from "./SubjectSwitcher";
import { TopNav } from "./TopNav";
import { useTopBarFit } from "./useTopBarFit";

interface TopBarProps extends AccountActions {
  user: AuthUser | null;
  homePath: string;
  navItems: NavEntry[];
  activeTo?: string;
}

/** One bar on one line: brand, menu, search and the account. Below 1024px the menu is the bottom bar. */
export function TopBar({ user, homePath, navItems, activeTo, ...actions }: TopBarProps) {
  const barRef = useRef<HTMLElement>(null);
  useTopBarFit(barRef);

  return (
    <header ref={barRef} className="app-top-bar">
      <Link to={homePath} className="app-brand">
        <LmsMark size={32} />
        <span className="app-brand-name">Tapiz LMS</span>
      </Link>
      <SubjectSwitcher />
      <FacultySwitcher />
      <TopNav navItems={navItems} activeTo={activeTo} />
      <span className="app-bar-space" />
      <PinnedMenu navItems={navItems} />
      <SearchButton />
      <HelpButton role={user?.role} />
      {user?.role === "student" && <NotificationBell className="size-9 rounded-lg hover:bg-ink-300" />}
      <AccountMenu user={user} {...actions} />
    </header>
  );
}
