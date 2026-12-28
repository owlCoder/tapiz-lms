import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { materialService } from "@stative/sdk/materials";
import type { SyllabusWeek } from "@stative/sdk/syllabus";
import { Button, Download, Edit, Layers, Trash } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { useFileStorageOff } from "../../../shared/hooks/useFileStorageOff";
import { FileStorageNotice } from "../../../shared/components/shared/FileStorageNotice";
import { qk } from "../../../shared/queryKeys";

interface SyllabusWeekListProps {
  subjectId: number;
  weeks: SyllabusWeek[];
  /** Teachers get the edit and delete buttons; students only read. */
  onEdit?: (week: SyllabusWeek) => void;
  onDelete?: (week: SyllabusWeek) => void;
}

const CHIP = "inline-flex max-w-full items-center gap-1.5 rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1.5 text-xs font-semibold text-txt-2";

export function SyllabusWeekList({ subjectId, weeks, onEdit, onDelete }: SyllabusWeekListProps) {
  const { t } = useNamespace("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  // The server only returns materials the reader may see; a link to any other one is skipped.
  const { data: materials = [] } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((r) => r.data),
    enabled: weeks.some((w) => w.materialIds.length > 0),
  });
  const materialById = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials]);
  const storageOff = useFileStorageOff();
  const hasFiles = weeks.some((week) => week.materialIds.some((id) => materialById.get(id)?.attachments.length));

  const download = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (error) {
      showToast(resolveApiError(error, t("materials.downloadError")), false);
    }
  };

  return (
    <>
    {hasFiles && <FileStorageNotice className="m-3" />}
    <ol>
      {weeks.map((week) => (
        <li key={week.id} className="flex items-start gap-3 border-t border-(--tapiz-card-border) px-4 py-3 first:border-t-0">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-ink-300 font-mono text-sm font-bold text-txt-1">{week.weekNumber}</span>
          <div className="min-w-0 flex-1">
            <p className="wrap-break-word text-sm font-semibold text-txt-1">{week.title}</p>
            {week.description && <p className="mt-0.5 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-txt-3">{week.description}</p>}
            {week.materialIds.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {week.materialIds.map((id) => {
                  const material = materialById.get(id);
                  if (!material) return null;
                  if (material.attachments.length === 0) {
                    return <span key={id} className={CHIP}><Layers size={12} className="shrink-0" /><span className="truncate">{material.title}</span></span>;
                  }
                  return material.attachments.map((attachment) => (
                    <button key={attachment.id} type="button" disabled={storageOff} onClick={() => void download(attachment.id)} className={`${CHIP} min-h-8 cursor-pointer hover:text-txt-1 disabled:cursor-not-allowed disabled:opacity-50`}>
                      <Download size={12} className="shrink-0" /><span className="truncate">{material.title}</span>
                    </button>
                  ));
                })}
              </div>
            )}
          </div>
          {onEdit && onDelete && (
            <div className="flex shrink-0 gap-1 max-sm:flex-col">
              <Button size="sm" variant="ghost" iconOnly icon={<Edit size={15} />} title={t("syllabus.edit")} aria-label={`${t("syllabus.edit")}: ${week.title}`} onClick={() => onEdit(week)} />
              <Button size="sm" variant="ghost" iconOnly icon={<Trash size={15} />} title={t("syllabus.delete")} aria-label={`${t("syllabus.delete")}: ${week.title}`} onClick={() => onDelete(week)} />
            </div>
          )}
        </li>
      ))}
    </ol>
    </>
  );
}
