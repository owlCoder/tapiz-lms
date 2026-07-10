// Header bar for the AttendanceModal showing session info and close button.
import { useTranslation } from "react-i18next";
import { Users, X } from "@tapizlabs/ui";
import type { Session } from "../../../../shared/models/Session";

interface Props {
  session: Session;
  onClose: () => void;
}

export function AttendanceModalHeader({ session, onClose }: Props) {
  const { t: tc } = useTranslation("common");
  const { t } = useTranslation("attendance");
  return (
    <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-tint-lavender flex items-center justify-center">
          <Users size={16} className="text-primary-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-txt-1">{t("filters.sessionNumber", { number: session.sessionNumber })}</p>
          <p className="text-xs text-txt-3">{t(`sessionTypes.${session.sessionType}`, { defaultValue: session.sessionType })}</p>
        </div>
      </div>
      <button onClick={onClose} title={tc("common.close")}
        className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-ink-200 text-txt-3 transition-colors">
        <X size={14} />
      </button>
    </div>
  );
}

