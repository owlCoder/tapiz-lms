import { ActionMenu, Ban, CheckCircle, Edit, Ellipsis, Progress, StatusBadge } from "@tapizlabs/ui";
import type { StudyProgram } from "@tapizlabs/sdk/faculty-manager";
import { useNamespace } from "../../../../i18n/useNamespace";

interface StudyProgramTableProps {
  programs: StudyProgram[];
  /** Students by the short name of their programme. */
  students: Map<string, number>;
  onEdit: (program: StudyProgram) => void;
  onToggle: (program: StudyProgram) => void;
}

/** The faculty's study programmes with how many study each, drawn against all of them on a wide screen. */
export function StudyProgramTable({ programs, students, onEdit, onToggle }: StudyProgramTableProps) {
  const { t } = useNamespace("admin");
  const all = programs.reduce((sum, program) => sum + (students.get(program.shortName) ?? 0), 0);

  return (
    <table className="w-full table-fixed border-collapse text-left">
      <thead>
        <tr className="border-b border-(--tapiz-card-border) text-xs font-semibold text-txt-3">
          <th scope="col" className="w-24 px-4 py-2">{t("fm.studyPrograms.columns.code")}</th>
          <th scope="col" className="px-2 py-2">{t("fm.studyPrograms.fields.name")}</th>
          <th scope="col" aria-hidden="true" className="hidden w-1/3 px-2 py-2 md:table-cell" />
          <th scope="col" className="w-24 px-2 py-2 text-right">{t("fm.studyPrograms.columns.students")}</th>
          <th scope="col" className="w-14 py-2 pr-3"><span className="sr-only">{t("fm.studyPrograms.columns.actions")}</span></th>
        </tr>
      </thead>
      <tbody>
        {programs.map((program) => (
          <tr key={program.id} className="border-b border-(--tapiz-card-border) last:border-b-0">
            <td className="truncate px-4 py-3 text-xs font-bold text-txt-2">{program.shortName}</td>
            <td className="px-2 py-3">
              <span className="block text-sm font-semibold wrap-break-word text-txt-1">{program.name}</span>
              {program.fullName && program.fullName !== program.name ? <span className="block text-xs wrap-break-word text-txt-3">{program.fullName}</span> : null}
              {program.englishName ? <span lang="en" className="block text-xs wrap-break-word text-txt-3">{program.englishName}</span> : null}
              {program.isActive ? null : <StatusBadge variant="inactive" label={t("shared.status.inactive")} />}
            </td>
            <td aria-hidden="true" className="hidden px-2 py-3 md:table-cell">
              <Progress value={students.get(program.shortName) ?? 0} max={all || 1} />
            </td>
            <td className="px-2 py-3 text-right text-sm font-semibold tabular-nums text-txt-1">{students.get(program.shortName) ?? 0}</td>
            <td className="py-2 pr-3 text-right">
              <ActionMenu
                buttonIconOnly
                buttonVariant="ghost"
                icon={<Ellipsis size={16} />}
                label={`${t("fm.studyPrograms.columns.actions")}: ${program.name}`}
                items={[
                  { key: "edit", label: t("shared.actions.edit"), icon: <Edit size={14} />, onSelect: () => onEdit(program) },
                  {
                    key: "toggle",
                    label: t(program.isActive ? "shared.actions.deactivate" : "shared.actions.activate"),
                    icon: program.isActive ? <Ban size={14} /> : <CheckCircle size={14} />,
                    danger: !!program.isActive,
                    onSelect: () => onToggle(program),
                  },
                ]}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
