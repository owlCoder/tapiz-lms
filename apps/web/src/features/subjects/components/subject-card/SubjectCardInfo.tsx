import { useTranslation } from "react-i18next";
import type { SubjectCardInfoProps } from "./types";

export function SubjectCardInfo({ subject }: SubjectCardInfoProps) {
  const { t } = useTranslation("subjects");

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-1.5 py-0.5 text-2xs font-semibold text-txt-1">
          {subject.code}
        </span>
        <span className="truncate text-xs-plus font-medium text-txt-1">{subject.name}</span>
      </div>
      {(subject.academicYear || !subject.isActive) && (
        <div className="mt-0.5 flex items-center gap-1.5">
          {subject.academicYear && <span className="text-3xs text-txt-4">{subject.academicYear}</span>}
          {!subject.isActive && (
            <span className="border border-border-hi px-1.5 py-px text-2xs font-semibold text-txt-3">
              {t("card.inactive")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
