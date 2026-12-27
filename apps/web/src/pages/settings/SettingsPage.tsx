import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { useAuth } from "../../features/auth";
import {
  AboutBlock,
  canSetEmailPreferences,
  DisplayBlock,
  NotificationsBlock,
  ProfileBand,
  SecurityBlock,
  StorageSettingsSection,
} from "../../features/settings";
import { useNamespace } from "../../i18n/useNamespace";

/** All settings on one page: the account across the top, the rest in columns, changed where they are. */
export default function SettingsPage() {
  const { t } = useNamespace("settings");
  const { user } = useAuth();
  // Storage is configured per faculty or university; a super admin bound to neither has nothing to configure.
  const storage = (user?.role === "super_admin" || user?.role === "faculty_manager") && (user.facultyId || user.universityId);

  return (
    <div className="space-y-3 pb-6">
      <ScreenTitle title={t("sidebar.settings")} />
      <ProfileBand />
      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
        <SecurityBlock />
        <DisplayBlock />
        <div className="flex min-w-0 flex-col gap-3">
          {canSetEmailPreferences(user?.role) ? <NotificationsBlock /> : null}
          {storage ? <StorageSettingsSection /> : null}
          <AboutBlock />
        </div>
      </div>
    </div>
  );
}
