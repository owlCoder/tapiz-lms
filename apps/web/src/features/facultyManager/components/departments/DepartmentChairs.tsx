import { Button, Edit, EmptyState, Layers, Panel, Plus, Trash, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EntityRow } from "../../../../shared/components/ui/EntityRow";
import type { FMChair } from "./types";

interface DepartmentChairsProps {
  chairs: FMChair[];
  /** People assigned to each chair, by chair id. */
  staff: Map<number, number>;
  onAdd: () => void;
  onStaff: (chairId: number) => void;
  onEdit: (chair: FMChair) => void;
  onDelete: (chair: FMChair) => void;
}

export function DepartmentChairs({ chairs, staff, onAdd, onStaff, onEdit, onDelete }: DepartmentChairsProps) {
  const { t } = useNamespace("admin");

  return (
    <div data-help="chairs" className="min-w-0">
      <Panel
        title={t("departments.sectionChairs")}
        icon={<Layers size={16} />}
        count={chairs.length}
        action={<Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={onAdd}>{t("fm.departments.toggleOpenChair")}</Button>}
      >
        {chairs.length === 0 ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState size="compact" surface={false} icon={<Layers size={20} />} title={t("departments.emptyChairsNone")} description={t("departments.emptyChairsHint")} />
          </div>
        ) : (
          <ul>
            {chairs.map((chair) => (
              <EntityRow
                key={chair.id}
                mark={chair.shortName ?? <Layers size={15} />}
                title={chair.name}
                meta={t("fm.kpiDashboard.assistantCount", { count: staff.get(chair.id) ?? 0 })}
                onSelect={() => onStaff(chair.id)}
                menuLabel={`${t("fm.departments.columns.actions")}: ${chair.name}`}
                menu={[
                  { key: "staff", label: t("fm.departments.chairAssistants.viewAll"), icon: <Users size={14} />, onSelect: () => onStaff(chair.id) },
                  { key: "edit", label: t("fm.departments.editLabel"), icon: <Edit size={14} />, onSelect: () => onEdit(chair) },
                  { key: "delete", label: t("fm.departments.confirm.deleteLabel"), icon: <Trash size={14} />, danger: true, onSelect: () => onDelete(chair) },
                ]}
              />
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
