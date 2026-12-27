import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "@tapizlabs/sdk/admin";
import { Ban, Button, Edit, EmptyState, Layers, Panel, Plus, RefreshCw, StatusBadge, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EntityRow } from "../../../../shared/components/ui/EntityRow";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Chair } from "./chairTypes";
import type { Department } from "./departmentTypes";
import type { Faculty } from "./facultyTypes";
import type { InstitutionActions } from "./institutionTypes";

interface FacultyStructureProps {
  faculty: Faculty;
  actions: InstitutionActions;
}

/** Departments of one faculty, and the chairs of the chosen department. */
export function FacultyStructure({ faculty, actions }: FacultyStructureProps) {
  const { t } = useNamespace("admin");
  const [departmentId, setDepartmentId] = useState<number | null>(null);

  const { data: departments = [], isLoading: loadingDepartments } = useQuery<Department[]>({
    queryKey: ["admin", "departments", faculty.id],
    queryFn: () => adminService.getDepartmentsByFaculty(faculty.id).then((r) => r.data),
  });
  // The first one until another is picked, so its chairs are there from the start.
  const department = departments.find((item) => item.id === departmentId) ?? departments[0] ?? null;
  const { data: chairs = [], isLoading: loadingChairs } = useQuery<Chair[]>({
    queryKey: ["admin", "chairs", department?.id],
    queryFn: () => adminService.getChairsByDepartment(department!.id).then((r) => r.data),
    enabled: department != null,
  });

  const archivedBadge = (isActive?: boolean) =>
    isActive ? null : <StatusBadge variant="warning" label={t("shared.status.archived")} />;
  const unitMenu = (isActive: boolean | undefined, onEdit: () => void, onArchive: () => void) => [
    { key: "edit", label: t("shared.actions.edit"), icon: <Edit size={14} />, onSelect: onEdit },
    isActive
      ? { key: "archive", label: t("departments.archive"), icon: <Ban size={14} />, danger: true, onSelect: onArchive }
      : { key: "restore", label: t("departments.restore"), icon: <RefreshCw size={14} />, onSelect: onArchive },
  ];

  return (
    <div className="grid items-start gap-3 xl:grid-cols-2">
      <Panel
        title={t("departments.sectionDepts")}
        icon={<Layers size={16} />}
        count={departments.length}
        action={
          <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => actions.openDialog({ type: "createDepartment", facultyId: faculty.id })}>
            {t("shared.actions.add")}
          </Button>
        }
      >
        {loadingDepartments ? (
          <PageLoadingState size="compact" />
        ) : departments.length === 0 ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState size="compact" surface={false} icon={<Layers size={20} />} title={t("departments.emptyDepts")} description={t("departments.emptyDeptsHint")} />
          </div>
        ) : (
          <ul>
            {departments.map((item) => (
              <EntityRow
                key={item.id}
                mark={item.shortName || <Layers size={15} />}
                title={item.name}
                badge={archivedBadge(item.isActive)}
                selected={item.id === department?.id}
                onSelect={() => setDepartmentId(item.id)}
                menuLabel={t("institutions.actionsFor", { name: item.name })}
                menu={unitMenu(
                  item.isActive,
                  () => actions.openDialog({ type: "editDepartment", department: item }),
                  () => actions.confirm({ type: "archiveDepartment", department: item }),
                )}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title={department ? t("departments.chairsOf", { name: department.name }) : t("departments.sectionChairs")}
        icon={<Users size={16} />}
        count={chairs.length}
        action={
          department ? (
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => actions.openDialog({ type: "createChair", departmentId: department.id })}>
              {t("shared.actions.add")}
            </Button>
          ) : undefined
        }
      >
        {!department ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState size="compact" surface={false} icon={<Users size={20} />} title={t("departments.sectionSelectDept")} description={t("departments.emptyChairs")} />
          </div>
        ) : loadingChairs ? (
          <PageLoadingState size="compact" />
        ) : chairs.length === 0 ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState size="compact" surface={false} icon={<Users size={20} />} title={t("departments.emptyChairsNone")} description={t("departments.emptyChairsHint")} />
          </div>
        ) : (
          <ul>
            {chairs.map((chair) => (
              <EntityRow
                key={chair.id}
                mark={chair.shortName || <Users size={15} />}
                title={chair.name}
                badge={archivedBadge(chair.isActive)}
                menuLabel={t("institutions.actionsFor", { name: chair.name })}
                menu={unitMenu(
                  chair.isActive,
                  () => actions.openDialog({ type: "editChair", chair }),
                  () => actions.confirm({ type: "archiveChair", chair }),
                )}
              />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
