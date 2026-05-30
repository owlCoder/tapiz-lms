import { useTranslation } from "react-i18next";
import type { SubjectCardInfoProps } from "./types";

export function SubjectCardInfo({ subject }: SubjectCardInfoProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 border border-primary-300/30 bg-primary-300/6 px-1.5 py-px font-mono text-[10px] font-bold tracking-[0.06em] text-primary-300">
          {subject.code}
        </span>
        <span className="truncate text-[13px] font-medium text-txt-1">{subject.name}</span>
      </div>
      {(subject.academicYear || !subject.isActive) && (
        <div className="mt-0.5 flex items-center gap-1.5">
          {subject.academicYear && <span className="font-mono text-[9px] text-txt-4">{subject.academicYear}</span>}
          {!subject.isActive && (
            <span className="border border-border-hi px-1.5 py-px font-mono text-[9px] uppercase tracking-[0.12em] text-txt-3">
              {t("card.inactive")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
