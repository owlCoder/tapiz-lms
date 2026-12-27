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
}: {
  isOpen?: boolean;
  onClose: () => void;
  user: UserNavBarInfo | null;
  navItems: NavEntry[];
  location: ReturnType<typeof useLocation>;
}) => {
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const { t } = useNamespace("common");

  if (navItems.length === 0) {
    return null;
  }

  const { primaryItems, extraEntries } = splitPrimaryAndExtraEntries(navItems);

  const closeSheet = () => setShowMoreSheet(false);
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
          extraEntries={extraEntries}
          allEntries={navItems}
          onClose={closeSheet}
          onSelectEntry={handleSelectEntry}
        />
      )}
    </>
  );
};
