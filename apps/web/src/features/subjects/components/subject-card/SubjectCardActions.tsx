import { useTranslation } from "react-i18next";
import { CheckCircle, Edit, EyeOff } from "../../../../shared/components/icons";
import { AbsenceThresholdBadge } from "./AbsenceThresholdBadge";
import { SelfEnrollmentToggle } from "./SelfEnrollmentToggle";
import { SubjectActionButton } from "./SubjectActionButton";
import type { SubjectCardActionsProps } from "./types";

export function SubjectCardActions({
  subject,
  onEdit,
  onDeactivate,
  onActivate,
  onToggleSelfEnrollment,
}: SubjectCardActionsProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="flex shrink-0 items-center gap-1" onClick={(event) => event.stopPropagation()}>
      <AbsenceThresholdBadge threshold={subject.absenceThreshold} />
      {onToggleSelfEnrollment && <SelfEnrollmentToggle subject={subject} onToggle={onToggleSelfEnrollment} />}
      {onEdit && (
        <SubjectActionButton tooltip={t("card.editTooltip")} hoverClass="hover:text-primary-300" onClick={onEdit}>
          <Edit size={15} />
        </SubjectActionButton>
      )}
      {onDeactivate && (
        <SubjectActionButton tooltip={t("card.archiveTooltip")} hoverClass="hover:text-warn" onClick={onDeactivate}>
          <EyeOff size={15} />
        </SubjectActionButton>
      )}
      {onActivate && (
        <SubjectActionButton tooltip={t("card.activateTooltip")} hoverClass="hover:text-good" onClick={onActivate}>
          <CheckCircle size={14} />
        </SubjectActionButton>
      )}
    </div>
  );
}
