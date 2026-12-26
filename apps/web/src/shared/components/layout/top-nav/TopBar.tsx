import { useSetAtom } from "jotai";
import { Link } from "react-router-dom";
import { Search } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { commandPaletteOpenAtom } from "../../../../store/command-palette";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import type { NavEntry } from "../../../../types/NavItem";
import { LmsMark } from "../../ui/LmsMark";
import { NotificationBell } from "../../ui/feedback/NotificationBell";
import { TopNav } from "./TopNav";
import { UserMenu } from "./UserMenu";

interface TopBarProps {
  user: AuthUser | null;
  homePath: string;
  navItems: NavEntry[];
  activeTo?: string;
  onSettings: () => void;
  onAppearance: () => void;
  onWhatsNew: () => void;
  onGuide?: () => void;
  onLogout: () => void;
}

export function TopBar({ user, homePath, navItems, activeTo, ...menu }: TopBarProps) {
  const { t } = useNamespace("common");
  const openSearch = useSetAtom(commandPaletteOpenAtom);

  return (
    <header className="app-top-bar">
      <Link to={homePath} className="app-brand">
        <LmsMark size={34} />
        <span>Tapiz LMS</span>
      </Link>
      {/* Phones use the bottom bar instead of the tabs. */}
      {/* Staff menus are longer, so they keep their own row on narrower screens. */}
      <div className={`order-last hidden w-full min-w-0 sm:flex ${user?.role === "student" ? "xl:order-none xl:w-auto" : "2xl:order-none 2xl:w-auto"}`}>
        <TopNav navItems={navItems} activeTo={activeTo} />
      </div>
      <span className="flex-1" />
      <button type="button" onClick={() => openSearch(true)} className="app-search-button" aria-label={t("commandPalette.placeholder")}>
        <Search size={16} />
        <span className="hidden 2xl:inline">{t("sidebar.search")}</span>
        <kbd className="hidden 2xl:inline">Ctrl K</kbd>
      </button>
      {user?.role === "student" && <NotificationBell className="px-2.5 py-2" />}
      <div className="hidden sm:block">
        <UserMenu user={user} {...menu} />
      </div>
    </header>
  );
}
