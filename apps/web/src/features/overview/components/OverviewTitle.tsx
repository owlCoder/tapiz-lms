import { useNavigate } from "react-router-dom";
import { Bell, Button, MessageSquare, Upload } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { DayTitle } from "../../../shared/components/ui/days/DayTitle";
import { assistantRoutes } from "../../../app/routing/routeCatalog";

interface OverviewTitleProps {
  now: Date;
  firstName: string;
  onNotify: () => void;
}

/** The teacher's greeting with the actions of the day. */
export function OverviewTitle({ now, firstName, onNotify }: OverviewTitleProps) {
  const { t } = useNamespace("dashboard");
  const navigate = useNavigate();

  return (
    <DayTitle now={now} firstName={firstName}>
      <Button variant="secondary" icon={<Bell size={16} />} onClick={onNotify}>{t("overview.notify")}</Button>
      {/* Phones reach these from the menu. */}
      <div className="hidden flex-wrap gap-2 sm:flex">
        <Button variant="secondary" icon={<MessageSquare size={16} />} onClick={() => navigate(assistantRoutes.announcements)}>{t("overview.newPost")}</Button>
        <Button variant="secondary" icon={<Upload size={16} />} onClick={() => navigate(assistantRoutes.materials)}>{t("overview.newMaterial")}</Button>
      </div>
    </DayTitle>
  );
}
