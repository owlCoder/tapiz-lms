import { useNamespace } from '../../../../i18n/useNamespace';
import { Edit, Ban, RefreshCw } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";

export interface Chair { id: number; name: string; shortName: string | null; isActive?: boolean; }

interface Props {
  ch: Chair;
  onEdit: (ch: Chair) => void;
  onArchive: (ch: Chair) => void;
}

export function ChairCard({ ch, onEdit, onArchive }: Props) {
  const { t } = useNamespace('admin');
  return (
    <div className={`border border-border bg-ink-200 p-3 transition-colors hover:border-border-hi ${!ch.isActive ? "opacity-50" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-txt-1 truncate">{ch.name}</div>
          {ch.shortName && <div className="font-mono text-[10px] text-txt-4 mt-0.5">{ch.shortName}</div>}
          {!ch.isActive && (
            <span className="inline-block mt-1 font-mono text-[9px] tracking-widest uppercase text-warn">{t("adminShared.status.archived")}</span>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => onEdit(ch)} />
          <Button
            variant={ch.isActive ? "outline-danger" : "outline-success"} size="xs"
            icon={ch.isActive ? <Ban size={11} /> : <RefreshCw size={11} />}
            onClick={() => onArchive(ch)}
          />
        </div>
      </div>
    </div>
  );
}
