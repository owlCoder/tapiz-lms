import { useNamespace } from "../../../../i18n/useNamespace";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import { AccountPanel, type AccountActions } from "./AccountPanel";
import { useDisclosure } from "./useDisclosure";

export type { AccountActions };

/** The reader's initials at the far right, with everything about the account and the product. */
export function AccountMenu({ user, ...actions }: AccountActions & { user: AuthUser | null }) {
  const { t } = useNamespace("common");
  const { open, toggle, close, rootRef, buttonRef } = useDisclosure();
  const name = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();

  return (
    <div ref={rootRef} className="relative">
      <button ref={buttonRef} type="button" onClick={toggle} aria-expanded={open} aria-label={`${t("sidebar.accountMenu")}: ${name}`} className="app-user-button">
        <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} />
        <span className="app-user-name">{name}</span>
      </button>
      {open && (
        <div className="app-account-menu">
          <AccountPanel user={user} onClose={close} {...actions} />
        </div>
      )}
    </div>
  );
}
