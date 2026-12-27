import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { Avatar, Checkbox } from "@tapizlabs/ui";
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
    return <PageLoadingState />;
  }

  if (assistants.length === 0) return null;

  return (
    <div>
      <h4 className="flex items-center justify-between text-sm font-semibold text-txt-1">
        {t("form.templateAssistantsLabel")}
        <span className="text-xs tabular-nums text-txt-3">{selectedAssistantIds.size}/{assistants.length}</span>
      </h4>
      <ul className="mt-2 rounded-xl border border-border">
        {assistants.map((a) => {
          const name = `${a.firstName} ${a.lastName}`;
          return (
            <li key={a.id} className="flex items-center gap-3 border-t border-border px-3 py-2 first:border-t-0">
              <Checkbox checked={selectedAssistantIds.has(a.id)} onChange={() => onToggle(a.id)} aria-label={name} />
              <Avatar name={name} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-txt-1">{name}</p>
                <p className="truncate text-xs text-txt-3">{a.email}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
