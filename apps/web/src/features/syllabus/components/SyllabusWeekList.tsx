import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { materialService } from "@tapizlabs/sdk/materials";
import type { SyllabusWeek } from "@tapizlabs/sdk/syllabus";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";

interface SyllabusWeekListProps {
  subjectId: number;
  weeks: SyllabusWeek[];
  /** Assistant view gets edit/delete controls; student view is read-only. */
  onEdit?: (week: SyllabusWeek) => void;
  onDelete?: (week: SyllabusWeek) => void;
}

export function SyllabusWeekList({ subjectId, weeks, onEdit, onDelete }: SyllabusWeekListProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const hasMaterialLinks = weeks.some((w) => w.materialIds.length > 0);
  // Backend scopes this to student-visible materials automatically, so a linked
  // material that isn't published yet simply won't resolve here - see below.
  const { data: materials = [] } = useQuery({
    queryKey: qk.materialsGrouped(subjectId),
    queryFn: () => materialService.listBySubjectGrouped(subjectId).then((r) => r.data),
    enabled: hasMaterialLinks,
  });
  const materialById = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials]);

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await materialService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("materials.downloadError")), false);
    }
  };

  return (
    <ol className="space-y-3">
      {weeks.map((week) => (
        <li key={week.id} className="flex gap-3 rounded-2xl border border-border/60 bg-ink-200/90 p-4 shadow-sm [contain-intrinsic-size:auto_96px] [content-visibility:auto]">
          <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
            <span className="text-sm font-bold text-primary-300">{week.weekNumber}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-txt-1">{week.title}</p>
            {week.description && <p className="mt-0.5 whitespace-pre-wrap text-xs text-txt-3">{week.description}</p>}
            {week.materialIds.length > 0 && (
              <div className="mt-2 flex flex-col gap-1">
                {week.materialIds.map((id) => {
                  const material = materialById.get(id);
                  if (!material) return null; // deleted or not-yet-visible material - soft link, skip
                  if (material.attachments.length === 0) {
                    return (
                      <span key={id} className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-ink-300/70 px-2.5 py-1.5 text-xs text-txt-2">
                        <Icon.Layers size={11} /> {material.title}
                      </span>
                    );
                  }
                  return material.attachments.map((att) => (
                    <button
                      key={att.id}
                      type="button"
                      onClick={() => handleDownload(att.id)}
                      className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border/60 bg-ink-300/70 px-2.5 py-1.5 text-xs text-txt-2 transition-colors hover:border-primary-300/40 hover:text-primary-300"
                    >
                      <Icon.Download size={11} /> {material.title}
                    </button>
                  ));
                })}
              </div>
            )}
          </div>
          {(onEdit || onDelete) && (
            <div className="flex shrink-0 items-start gap-1.5">
              {onEdit && (
                <Button variant="secondary" size="sm" icon={<Icon.Edit size={13} />} onClick={() => onEdit(week)}>
                  {t("syllabus.edit")}
                </Button>
              )}
              {onDelete && (
                <Button variant="secondary" size="sm" icon={<Icon.Trash size={13} />} onClick={() => onDelete(week)}>
                  {t("syllabus.delete")}
                </Button>
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
