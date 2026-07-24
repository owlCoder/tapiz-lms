import { useTranslation } from "react-i18next";
import { ActionMenu, Badge, Ban, Book, CheckCircle, Edit, Gear } from "@tapizlabs/ui";
import {
  COMPACT_CARD_CLASSNAME,
  COMPACT_CARD_EDGE_GLYPH_CLASSNAME,
} from "../../../shared/components/ui/listRowStyles";
import type { StudyProgram } from "@tapizlabs/sdk/faculty-manager";

interface StudyProgramCardProps {
  program: StudyProgram;
  onEdit: (program: StudyProgram) => void;
  onToggle: (program: StudyProgram) => void;
}

export function StudyProgramCard({ program, onEdit, onToggle }: StudyProgramCardProps) {
  const { t } = useTranslation("admin");

  return (
    <article className={`${COMPACT_CARD_CLASSNAME} ${program.isActive ? "" : "opacity-60"}`}>
      <Book aria-hidden="true" className={COMPACT_CARD_EDGE_GLYPH_CLASSNAME} />

      <div className="relative flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-300/15 bg-primary-300/8 text-[10px] font-bold text-primary-300">
          {program.shortName}
        </span>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-txt-1">{program.name}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {program.englishName && <Badge>{program.englishName}</Badge>}
            {!program.isActive && <Badge variant="muted">{t("shared.status.inactive")}</Badge>}
          </div>
        </div>

        <div className="shrink-0">
          <ActionMenu
            label={t("fm.studyPrograms.columns.actions")}
            icon={<Gear size={12} />}
            buttonVariant="secondary"
            buttonSize="xs"
            menuStyle={{ minWidth: "12rem" }}
            items={[
              {
                key: "edit",
                label: t("shared.actions.edit"),
                icon: <Edit size={14} />,
                onSelect: () => onEdit(program),
              },
              {
                key: "toggle",
                label: program.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate"),
                icon: program.isActive ? <Ban size={14} /> : <CheckCircle size={14} />,
                danger: !!program.isActive,
                onSelect: () => onToggle(program),
              },
            ]}
          />
        </div>
      </div>
    </article>
  );
}
