import { useNamespace } from '../../../../i18n/useNamespace';
import { Edit, Ban, RefreshCw } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { StatusBadge } from "../../../../shared/components/ui/feedback/StatusBadge";

export interface Department { id: number; name: string; shortName: string | null; isActive?: boolean; }

interface Props {
  d: Department;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: (d: Department) => void;
  onArchive: (d: Department) => void;
}

export function DepartmentCard({ d, isSelected, onSelect, onEdit, onArchive }: Props) {
  const { t } = useNamespace('admin');
  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer rounded-lg border border-border bg-ink-200 p-3 transition-colors ${
        isSelected ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : "hover:border-border-hi hover:bg-ink-300/30"
      } ${!d.isActive ? "opacity-50" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-txt-1 truncate">{d.name}</div>
          {d.shortName && <div className="text-2xs text-txt-4 mt-0.5">{d.shortName}</div>}
          {!d.isActive && (
            <span className="inline-block mt-1"><StatusBadge variant="warning" label={t("shared.status.archived")} /></span>
          )}
        </div>
        <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => onEdit(d)} />
          <Button
            variant={d.isActive ? "outline-danger" : "outline-success"} size="xs"
            icon={d.isActive ? <Ban size={11} /> : <RefreshCw size={11} />}
            onClick={() => onArchive(d)}
          />
        </div>
      </div>
    </div>
  );
}

