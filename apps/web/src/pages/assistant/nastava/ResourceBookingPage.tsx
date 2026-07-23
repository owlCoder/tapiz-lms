import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { InfoBanner } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { ResourceTimelinePanel } from "../../../features/resourceBooking";
import { useAuth } from "../../../features/auth/hooks/useAuth";

/**
 * Shared timeline page for both roles (routed at `/assistant/resource-booking` and
 * `/faculty-manager/resource-booking`): assistants get a read-only-until-they-click-a-slot
 * timeline (request only); FM additionally gets direct/guest booking and can cancel from here.
 */
export default function ResourceBookingPage() {
  const { t } = useTranslation("resourceBooking");
  const { user } = useAuth();
  const mode = user?.role === "faculty_manager" ? "fm" : "assistant";

  return (
    <div className="flex w-full flex-col gap-6 px-2 py-6">
      <PageHeader
        title={t("page.title")}
        subtitle={t("page.subtitle")}
        icon={<Icon.CalendarMonth size={20} />}
        aside={<InfoBanner text={mode === "fm" ? t("page.info") : t("timeline.assistantInfo")} />}
      />
      <ResourceTimelinePanel mode={mode} />
    </div>
  );
}
