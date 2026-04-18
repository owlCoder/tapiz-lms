// User name and role label shown in the desktop header.
import { UserNavBarInfo } from "../../../types/UserNavBarInfo";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";

export const DesktopUserInfo = ({ user }: { user: UserNavBarInfo | null }) => (
  <div className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 px-2 select-none">
    <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
    <span className="text-gray-600 font-medium">{user?.firstName} {user?.lastName}</span>
  </div>
);
