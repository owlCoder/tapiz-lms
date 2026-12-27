import { ActionMenu, Button, ChevronLeft, Edit, Ellipsis, HardDrive, Trash } from "@tapizlabs/ui";
import type { DepartmentUsageRowDto } from "@tapizlabs/sdk/contracts";
import { useNamespace } from "../../../../i18n/useNamespace";
import { formatBytes } from "../../../storage-admin";
import type { FMDepartment } from "./types";

interface DepartmentSummaryProps {
  department: FMDepartment;
  usage: DepartmentUsageRowDto | undefined;
  onBack: () => void;
  onEdit: () => void;
  onQuota: () => void;
  onDelete: () => void;
}

/** The chosen department: its name, how many study there and the space set aside for it. */
export function DepartmentSummary({ department, usage, onBack, onEdit, onQuota, onDelete }: DepartmentSummaryProps) {
  const { t } = useNamespace("admin");

  return (
    <section data-help="summary" className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <div className="px-3 pt-3 lg:hidden">
        <Button variant="ghost" size="sm" icon={<ChevronLeft size={16} />} onClick={onBack}>{t("directory.back")}</Button>
      </div>
      <header className="flex items-start gap-3 px-4 py-4">
        <span className="min-w-0 flex-1">
          <h2 className="text-lg font-bold wrap-break-word text-txt-1">{department.name}</h2>
          {department.shortName ? <p className="text-sm text-txt-3">{department.shortName}</p> : null}
        </span>
        <ActionMenu
          buttonIconOnly
          buttonVariant="ghost"
          icon={<Ellipsis size={16} />}
          label={`${t("fm.departments.columns.actions")}: ${department.name}`}
          items={[
            { key: "edit", label: t("fm.departments.editLabel"), icon: <Edit size={14} />, onSelect: onEdit },
            { key: "delete", label: t("fm.departments.confirm.deleteLabel"), icon: <Trash size={14} />, danger: true, onSelect: onDelete },
          ]}
        />
      </header>
      <dl className="grid border-t border-(--tapiz-card-border) sm:grid-cols-2">
        <div className="min-w-0 px-4 py-3">
          <dt className="text-xs text-txt-3">{t("departmentUsage.columns.activeStudents")}</dt>
          <dd className="text-2xl font-bold tabular-nums text-txt-1">{usage?.activeStudentCount ?? "-"}</dd>
          {usage && usage.bySmer.length > 0 ? (
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {usage.bySmer.map((row) => (
                <span key={row.smer} className="rounded-md bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-xs font-semibold tabular-nums text-txt-2">{row.smer} {row.activeStudentCount}</span>
              ))}
            </dd>
          ) : null}
          <dd className="mt-1.5 text-xs text-txt-3">{t("departmentUsage.studentCountCaveat")}</dd>
        </div>
        <div className="min-w-0 border-t border-(--tapiz-card-border) px-4 py-3 sm:border-t-0 sm:border-l">
          <dt className="text-xs text-txt-3">{t("departmentUsage.columns.maxStorage")}</dt>
          <dd className="text-2xl font-bold tabular-nums text-txt-1">{usage?.maxStorageBytes != null ? formatBytes(usage.maxStorageBytes) : "-"}</dd>
          {usage?.maxStorageBytes == null ? <dd className="mt-1 text-xs text-txt-3">{t("departmentUsage.noQuota")}</dd> : null}
          <dd className="mt-2">
            <Button variant="secondary" size="sm" icon={<HardDrive size={14} />} onClick={onQuota}>{t("fm.departments.quota.action")}</Button>
          </dd>
        </div>
      </dl>
    </section>
  );
}
