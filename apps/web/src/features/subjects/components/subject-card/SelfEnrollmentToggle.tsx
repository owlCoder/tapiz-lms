import { useTranslation } from "react-i18next";
import { Tooltip } from "../../../../shared/components/ui/Tooltip";
import type { Subject } from "../../../../shared/models/Subject";

export function SelfEnrollmentToggle({
  subject,
  onToggle,
}: {
  subject: Subject;
  onToggle: (enabled: boolean) => void;
}) {
  const { t } = useTranslation("subjects");

  return (
    <Tooltip text={subject.allowSelfEnrollment ? t("card.selfEnrollOn") : t("card.selfEnrollOff")}>
      <button
        onClick={() => onToggle(!subject.allowSelfEnrollment)}
        className={`flex cursor-pointer items-center gap-1.25 px-2 py-1 text-[11px] font-semibold transition-all ${
          subject.allowSelfEnrollment
            ? "border border-good/35 bg-good/8 text-good"
            : "border border-border-hi bg-transparent text-txt-3"
        }`}
        type="button"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <line x1="19" y1="8" x2="19" y2="14" />
          <line x1="22" y1="11" x2="16" y2="11" />
        </svg>
        <span className="hidden md:inline">{t("card.enroll")}</span>
        <span className={`hidden size-1.25 shrink-0 md:block ${subject.allowSelfEnrollment ? "bg-good" : "bg-border-hi"}`} />
      </button>
    </Tooltip>
  );
}
