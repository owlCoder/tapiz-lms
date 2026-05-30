import { useTranslation } from "react-i18next";
import type { SubjectCardDragHandleProps } from "./types";

export function SubjectCardDragHandle({ dragHandleProps }: SubjectCardDragHandleProps) {
  const { t } = useTranslation("subjects");

  return (
    <div
      {...dragHandleProps}
      onClick={(event) => event.stopPropagation()}
      title={t("list.dragTooltip")}
      className="-ml-0.5 shrink-0 cursor-grab select-none p-0.5 text-txt-4"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <rect x="8" y="4" width="2.5" height="2.5" />
        <rect x="13.5" y="4" width="2.5" height="2.5" />
        <rect x="8" y="10.75" width="2.5" height="2.5" />
        <rect x="13.5" y="10.75" width="2.5" height="2.5" />
        <rect x="8" y="17.5" width="2.5" height="2.5" />
        <rect x="13.5" y="17.5" width="2.5" height="2.5" />
      </svg>
    </div>
  );
}
