import { ActionMenu, Button, Edit, Ellipsis, EmptyState, Image, Panel, Plus, Trash, University as UniversityIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EntityRow } from "../../../../shared/components/ui/EntityRow";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useFacultiesByUniversity } from "../../hooks";
import type { Faculty } from "./facultyTypes";
import type { InstitutionActions } from "./institutionTypes";
import type { University } from "./universityTypes";

interface UniversityPanelProps {
  university: University;
  selectedFacultyId: number | null;
  onSelectFaculty: (faculty: Faculty) => void;
  actions: InstitutionActions;
}

/** A university with its faculties. */
export function UniversityPanel({ university, selectedFacultyId, onSelectFaculty, actions }: UniversityPanelProps) {
  const { t } = useNamespace("admin");
  const { data: faculties = [], isLoading } = useFacultiesByUniversity(university.id);
  const addFaculty = () => actions.openDialog({ type: "createFaculty", universityId: university.id });

  return (
    <Panel
      title={university.name}
      icon={<UniversityIcon size={16} />}
      count={faculties.length}
      action={
        <ActionMenu
          buttonIconOnly
          buttonVariant="ghost"
          icon={<Ellipsis size={16} />}
          label={t("institutions.actionsFor", { name: university.name })}
          items={[
            { key: "add", label: t("faculties.toggleOpen"), icon: <Plus size={14} />, onSelect: addFaculty },
            { key: "edit", label: t("shared.actions.edit"), icon: <Edit size={14} />, onSelect: () => actions.openDialog({ type: "editUniversity", university }) },
            { key: "delete", label: t("shared.actions.delete"), icon: <Trash size={14} />, danger: true, onSelect: () => actions.confirm({ type: "deleteUniversity", university }) },
          ]}
        />
      }
    >
      {isLoading ? (
        <PageLoadingState size="compact" />
      ) : faculties.length === 0 ? (
        <div className="border-t border-(--tapiz-card-border)">
          <EmptyState
            size="compact"
            surface={false}
            icon={<UniversityIcon size={20} />}
            title={t("faculties.empty")}
            description={t("faculties.emptyHint")}
            action={<Button size="sm" icon={<Plus size={14} />} onClick={addFaculty}>{t("faculties.toggleOpen")}</Button>}
          />
        </div>
      ) : (
        <ul>
          {faculties.map((faculty: Faculty) => (
            <EntityRow
              key={faculty.id}
              mark={faculty.logoUrl ? <img src={faculty.logoUrl} alt="" className="max-h-7 max-w-full object-contain" /> : faculty.shortName}
              title={faculty.name}
              selected={faculty.id === selectedFacultyId}
              onSelect={() => onSelectFaculty(faculty)}
              menuLabel={t("institutions.actionsFor", { name: faculty.name })}
              menu={[
                { key: "edit", label: t("shared.actions.edit"), icon: <Edit size={14} />, onSelect: () => actions.openDialog({ type: "editFaculty", faculty }) },
                { key: "logo", label: t("shared.actions.logo"), icon: <Image size={14} />, onSelect: () => actions.editLogo(faculty) },
                { key: "delete", label: t("shared.actions.delete"), icon: <Trash size={14} />, danger: true, onSelect: () => actions.confirm({ type: "deleteFaculty", faculty }) },
              ]}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}
