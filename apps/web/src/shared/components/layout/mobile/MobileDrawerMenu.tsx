import { useNamespace } from "../../../../i18n/useNamespace";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import type { NavEntry } from "../../../../types/NavItem";
import type { UserNavBarInfo } from "../../../../types/UserNavBarInfo";
import { useLanguage, type Language } from "../../../../shared/hooks/useLanguage";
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
  const { language, setLanguage } = useLanguage();
  const { t } = useNamespace("common");

  const languageOptions: { value: Language; label: string; short: string }[] = [
    { value: "sr", label: t("language.sr"), short: t("language.srShort") },
    { value: "sr-Cyrl", label: t("language.srCyrl"), short: t("language.srCyrlShort") },
    { value: "en", label: t("language.en"), short: t("language.enShort") },
    { value: "hu", label: t("language.hu"), short: t("language.huShort") },
    { value: "fr", label: t("language.fr"), short: t("language.frShort") },
  ];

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
          accountLabel={t("mobile.account")}
          languageLabel={t("language.label")}
          settingsLabel={t("mobile.settings")}
          appearanceLabel={t("mobile.appearance")}
          guideLabel={t("mobile.guide")}
          logoutLabel={t("mobile.logout")}
          languageOptions={languageOptions}
          activeLanguage={language}
          extraEntries={extraEntries}
          onClose={closeSheet}
          onSettings={handleSettings}
          onAppearance={handleAppearance}
          onGuide={onGuideClick ? handleGuide : undefined}
          onLogout={handleLogout}
          onLanguageChange={setLanguage}
          onSelectEntry={handleSelectEntry}
        />
      )}
    </>
  );
};
