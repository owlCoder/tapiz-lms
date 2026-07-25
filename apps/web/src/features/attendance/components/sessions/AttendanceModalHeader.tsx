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
    <div className="flex min-h-18 shrink-0 items-center justify-between border-b border-border/60 px-5 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary-300/20 bg-primary-300/8">
          <Users size={16} className="text-primary-300" />
        </div>
        <div>
          <p className="font-display text-base font-semibold text-txt-1">{t("filters.sessionNumber", { number: session.sessionNumber })}</p>
          <p className="mt-0.5 text-xs-plus text-txt-3">{t(`sessionTypes.${session.sessionType}`, { defaultValue: session.sessionType })}</p>
        </div>
      </div>
      <button type="button" onClick={onClose} title={tc("common.close")} aria-label={tc("common.close")}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-txt-3 transition-colors hover:border-border-hi hover:bg-ink-300 hover:text-txt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300/45">
        <X size={14} />
      </button>
    </div>
  );
}
