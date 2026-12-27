import { useState } from "react";
import { useNamespace } from "../../i18n/useNamespace";
import { useAuth } from "../../features/auth";
import { SendNotificationModal } from "../../features/notifications";
import { TeacherOverview } from "../../features/overview";
import { useAssistantProfile } from "../../features/settings";

export default function AssistantDashboard() {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const { data: profile } = useAssistantProfile();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <>
      <TeacherOverview
        firstName={profile?.firstName ?? user?.firstName ?? t("assistant.heroFallback")}
        onNotify={() => setNotifOpen(true)}
      />
      {notifOpen ? <SendNotificationModal onClose={() => setNotifOpen(false)} /> : null}
    </>
  );
}
