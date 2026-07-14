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
  // new subject (they're already its owner) — SubjectTemplateService drops the owner's id from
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
      <label className="label mb-1.5 block">{t("form.templateAssistantsLabel")}</label>
      <div className="space-y-1.5 rounded-lg border border-border bg-ink-300 p-2">
        {assistants.map((a) => (
          <label key={a.id} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-ink-200">
            <Checkbox checked={selectedAssistantIds.has(a.id)} onChange={() => onToggle(a.id)} size="md" />
            <span className="truncate text-sm text-txt-2">
              {a.firstName} {a.lastName} <span className="text-txt-4">({a.email})</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
