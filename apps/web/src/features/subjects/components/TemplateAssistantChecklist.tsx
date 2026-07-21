import { useTranslation } from "react-i18next";
import { Checkbox, Skeleton } from "@tapizlabs/ui";
import { useSubjectAssistants } from "../hooks/useSubjectQueries";

interface TemplateAssistantChecklistProps {
  templateSubjectId: number;
  selectedAssistantIds: Set<number>;
  onToggle: (assistantId: number) => void;
}

export function TemplateAssistantChecklist({ templateSubjectId, selectedAssistantIds, onToggle }: TemplateAssistantChecklistProps) {
  const { t } = useTranslation("subjects");
  const { data: rawAssistants = [], isLoading } = useSubjectAssistants(templateSubjectId);
  // The owner is always included in this list but can't be "copied" as a co-assistant onto the
  // new subject (they're already its owner) - SubjectTemplateService drops the owner's id from
  // copyAssistantIds server-side, so excluding it here too avoids an offerable-but-silently-dropped checkbox.
  const assistants = rawAssistants.filter((a) => !a.isOwner);

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  if (assistants.length === 0) return null;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="label mb-0 block">{t("form.templateAssistantsLabel")}</label>
        <span className="text-[11px] font-semibold text-txt-4">
          {selectedAssistantIds.size}/{assistants.length}
        </span>
      </div>
      <div className="space-y-1.5">
        {assistants.map((a) => {
          const isSelected = selectedAssistantIds.has(a.id);
          return (
            <label
              key={a.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition-colors ${
                isSelected ? "border-primary-300/40 bg-primary-300/8" : "border-border bg-ink-200 hover:border-primary-300/30 hover:bg-primary-300/8"
              }`}
            >
              <Checkbox checked={isSelected} onChange={() => onToggle(a.id)} size="md" />
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-primary-300)_14%,var(--color-ink-100))]">
                <span className="text-xs font-bold text-primary-300">
                  {a.firstName[0]}
                  {a.lastName[0]}
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-txt-1">
                  {a.firstName} {a.lastName}
                </p>
                <p className="truncate text-xs text-txt-3">{a.email}</p>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
