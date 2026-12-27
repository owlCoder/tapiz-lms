import { Icons } from "@tapizlabs/ui";
import { useDisclosure } from "../../../../shared/components/layout/shell/useDisclosure";
import { useNamespace } from "../../../../i18n/useNamespace";
import { NavPreferencesPanel } from "./NavPreferencesPanel";

/** One button in the public header for everything about how the site looks and reads. */
export function NavPreferences() {
  const { t } = useNamespace("landing");
  const { open, toggle, close, rootRef, buttonRef } = useDisclosure();

  return (
    <div ref={rootRef} className="site-preferences">
      <button ref={buttonRef} type="button" onClick={toggle} aria-expanded={open} aria-label={t("navbar.preferences")} title={t("navbar.preferences")} className="site-icon-button">
        {Icons.gear}
      </button>
      {open && (
        <div className="app-account-menu">
          <NavPreferencesPanel onNavigate={close} />
        </div>
      )}
    </div>
  );
}
