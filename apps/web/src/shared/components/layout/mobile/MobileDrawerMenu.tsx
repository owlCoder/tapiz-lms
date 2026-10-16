import { useNamespace } from "../../../../i18n/useNamespace";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import type { NavEntry } from "../../../../types/NavItem";
import type { UserNavBarInfo } from "../../../../types/UserNavBarInfo";
import {
  MobileDrawerBottomBar,
  MobileDrawerSheet,
  roleLabel,
  splitPrimaryAndExtraEntries,
} from "./drawer";

export const MobileDrawerMenu = ({
  onClose,
  user,
  navItems,
  location,
  onSettingsClick,
  onAppearanceClick,
  onGuideClick,
  onLogout,
}: {
  isOpen?: boolean;
  onClose: () => void;
  user: UserNavBarInfo | null;
  navItems: NavEntry[];
  location: ReturnType<typeof useLocation>;
  onSettingsClick: () => void;
  onAppearanceClick: () => void;
  onGuideClick?: () => void;
  onLogout: () => void;
}) => {
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const { t } = useNamespace("common");

  if (navItems.length === 0) {
    return null;
  }

  const { primaryItems, extraEntries } = splitPrimaryAndExtraEntries(navItems);

  const closeSheet = () => setShowMoreSheet(false);
  const handleSettings = () => {
    closeSheet();
    onSettingsClick();
  };
  const handleAppearance = () => {
    closeSheet();
    onAppearanceClick();
  };
  const handleGuide = () => {
    closeSheet();
    onGuideClick?.();
  };
  const handleLogout = () => {
    closeSheet();
    onLogout();
  };
  const handleSelectEntry = () => {
    closeSheet();
    onClose();
  };

  return (
    <>
      <MobileDrawerBottomBar
        primaryItems={primaryItems}
        pathname={location.pathname}
        moreLabel={t("mobile.more")}
        onClose={onClose}
        onMoreOpen={() => setShowMoreSheet(true)}
      />

      {showMoreSheet && (
        <MobileDrawerSheet
          user={user}
          pathname={location.pathname}
          roleLabel={roleLabel(user?.role, t)}
          closeLabel={t("common.close")}
          accountLabel={t("mobile.account")}
          settingsLabel={t("mobile.settings")}
          appearanceLabel={t("mobile.appearance")}
          guideLabel={t("mobile.guide")}
          logoutLabel={t("mobile.logout")}
          extraEntries={extraEntries}
          allEntries={navItems}
          onClose={closeSheet}
          onSettings={handleSettings}
          onAppearance={handleAppearance}
          onGuide={onGuideClick ? handleGuide : undefined}
          onLogout={handleLogout}
          onSelectEntry={handleSelectEntry}
        />
      )}
    </>
  );
};
