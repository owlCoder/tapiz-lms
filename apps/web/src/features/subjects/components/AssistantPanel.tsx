import { Avatar, Button, ListRow, Panel, UserMinus, Users } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useNamespace } from "../../../i18n/useNamespace";
import { useRemoveAssistant, useSubjectAssistants } from "../hooks/useSubjectQueries";
import { AddAssistantField } from "./AddAssistantField";

interface AssistantPanelProps {
  subjectId: number;
  isOwner: boolean;
  onShowToast: (msg: string, ok: boolean) => void;
}

/** Who teaches the subject. The owner adds and removes the others. */
export function AssistantPanel({ subjectId, isOwner, onShowToast }: AssistantPanelProps) {
  const { t } = useNamespace("subjects");
  const { data: assistants = [], isLoading } = useSubjectAssistants(subjectId);
  const removeMutation = useRemoveAssistant(subjectId);

  const remove = (assistantId: number) => {
    removeMutation.mutate(assistantId, {
      onSuccess: () => onShowToast(t("assistants.toastRemoved"), true),
      onError: () => onShowToast(t("assistants.toastRemoveError"), false),
    });
  };

  return (
    <Panel title={t("assistants.title")} icon={<Users size={17} />} count={assistants.length}>
      {isLoading ? (
        <div className="border-t border-(--tapiz-card-border) p-4"><PageLoadingState size="compact" /></div>
      ) : (
        <ul>
          {assistants.map((a) => (
            <ListRow
              key={a.id}
              lead={<Avatar name={`${a.firstName} ${a.lastName}`} size="sm" />}
              title={`${a.firstName} ${a.lastName}`}
              detail={a.email}
              end={a.isOwner || !isOwner ? (
                <span className="rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1 text-xs font-semibold text-txt-2">
                  {t(a.isOwner ? "assistants.owner" : "assistants.coAssistant")}
                </span>
              ) : (
                <Button size="sm" variant="ghost" icon={<UserMinus size={15} />} loading={removeMutation.isPending && removeMutation.variables === a.id} onClick={() => remove(a.id)}>
                  {t("assistants.remove")}
                </Button>
              )}
            />
          ))}
        </ul>
      )}
      {isOwner && <AddAssistantField subjectId={subjectId} assignedIds={assistants.map((a) => a.id)} onShowToast={onShowToast} />}
    </Panel>
  );
}
