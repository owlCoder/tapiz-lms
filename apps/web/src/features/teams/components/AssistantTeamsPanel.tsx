import { useState } from "react";
import { Button, ConfirmDialog, EmptyState, Plus, Repeat, Trash, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { useScoreColumnOptions } from "../../scoresheet";
import { useSubjectStudents } from "../../subjects";
import { useAddTeamMembersBulk, useDeleteTeam, useRemoveTeamMember, useTeams } from "../hooks/useTeams";
import { byTeamName } from "../models/teams";
import { AddMembersDialog } from "./AddMembersDialog";
import { RandomizeTeamsDialog } from "./RandomizeTeamsDialog";
import { TeamDetail } from "./TeamDetail";
import { TeamFormDialog } from "./TeamFormDialog";
import { TeamListPanel } from "./TeamListPanel";
import { UnassignedPanel } from "./UnassignedPanel";

interface AssistantTeamsPanelProps {
  subjectId: number;
  subjectName: string;
}

type Dialog = "create" | "edit" | "add" | "delete" | "randomize" | null;

/** The teams of one subject: the list on the left, the chosen team on the right. */
export function AssistantTeamsPanel({ subjectId, subjectName }: AssistantTeamsPanelProps) {
  const { t } = useNamespace("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const { data: unsorted = [], isLoading } = useTeams(subjectId);
  const { data: enrolled = [], isLoading: loadingStudents } = useSubjectStudents(subjectId);
  const { scoreColumns } = useScoreColumnOptions(subjectId);
  const deleteTeam = useDeleteTeam(subjectId);
  const addMembers = useAddTeamMembersBulk(subjectId);
  const removeMember = useRemoveTeamMember(subjectId);
  /** `null` until something is chosen: wide screens then show the first team, phones the list. */
  const [selection, setSelection] = useState<number | "unassigned" | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const teams = [...unsorted].sort(byTeamName);
  const assigned = new Set(teams.flatMap((team) => team.members.map((member) => member.studentId)));
  const unassigned = enrolled.map((entry) => entry.student).filter((student) => !assigned.has(student.id));
  const showUnassigned = selection === "unassigned" && unassigned.length > 0;
  const team = showUnassigned ? null : teams.find((item) => item.id === selection) ?? teams[0] ?? null;
  const chosen = showUnassigned || (team !== null && team.id === selection);
  const loading = isLoading || loadingStudents;

  const report = (error: unknown, key: string) => showToast(resolveApiError(error, t(key)), false);
  const close = () => setDialog(null);
  const back = () => setSelection(null);

  const confirmDelete = async () => {
    if (!team) return;
    try {
      await deleteTeam.mutateAsync(team.id);
      setSelection(null);
      showToast(t("teams.deleteSuccess"), true);
    } catch (error) {
      report(error, "teams.deleteError");
    }
    close();
  };

  return (
    <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      <ScreenTitle
        title={t("teamsPage.title")}
        subtitle={loading ? subjectName : `${subjectName} · ${t("teamsPage.teamCount", { count: teams.length })} · ${t("teamsPage.unassignedCount", { value: unassigned.length })}`}
      >
        <Button variant="secondary" icon={<Repeat size={16} />} disabled={loading || unassigned.length === 0} onClick={() => setDialog("randomize")}>
          {t("teams.randomize.open")}
        </Button>
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => setDialog("create")}>{t("teams.newTeam")}</Button>
      </ScreenTitle>

      {loading ? (
        <PageLoadingState />
      ) : teams.length === 0 ? (
        <EmptyState
          size="large"
          icon={<Users />}
          title={t("teams.emptyTitle")}
          description={t(enrolled.length === 0 ? "teams.emptyNoStudents" : "teams.emptyBody")}
          action={<Button variant="primary" icon={<Plus size={16} />} onClick={() => setDialog("create")}>{t("teams.newTeam")}</Button>}
        />
      ) : (
        /* Phones show the list or the chosen team, never both. */
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <div className={chosen ? "hidden lg:block" : ""}>
            <TeamListPanel teams={teams} unassignedCount={unassigned.length} selected={showUnassigned ? "unassigned" : team?.id ?? null} onSelect={setSelection} />
          </div>
          <div className={chosen ? "min-w-0" : "hidden min-w-0 lg:block"}>
            {showUnassigned ? (
              <UnassignedPanel students={unassigned} onBack={back} onRandomize={() => setDialog("randomize")} />
            ) : team ? (
              <TeamDetail
                key={team.id}
                team={team}
                column={scoreColumns.find((column) => column.id === team.scoreColumnId) ?? null}
                canAdd={unassigned.length > 0}
                onBack={back}
                onEdit={() => setDialog("edit")}
                onDelete={() => setDialog("delete")}
                onAdd={() => setDialog("add")}
                onRemove={(studentId) => removeMember.mutate({ teamId: team.id, studentId }, { onError: (error) => report(error, "teams.removeMemberError") })}
              />
            ) : null}
          </div>
        </div>
      )}

      {(dialog === "create" || (dialog === "edit" && team)) && (
        <TeamFormDialog
          subjectId={subjectId}
          team={dialog === "edit" ? team ?? undefined : undefined}
          onClose={close}
          onSaved={(teamId) => {
            setSelection(teamId);
            showToast(t(dialog === "edit" ? "teams.form.updated" : "teams.form.created"), true);
            close();
          }}
        />
      )}
      {dialog === "randomize" && (
        <RandomizeTeamsDialog
          subjectId={subjectId}
          unassignedCount={unassigned.length}
          onClose={close}
          onDone={() => {
            setSelection(null);
            showToast(t("teams.randomize.success"), true);
            close();
          }}
        />
      )}
      {dialog === "add" && team && (
        <AddMembersDialog
          teamName={team.name}
          students={unassigned}
          adding={addMembers.isPending}
          onClose={close}
          onAdd={async (studentIds) => {
            try {
              await addMembers.mutateAsync({ teamId: team.id, studentIds });
              showToast(t("teams.addMembers.success"), true);
              return true;
            } catch (error) {
              report(error, "teams.addMemberError");
              return false;
            }
          }}
        />
      )}
      {dialog === "delete" && team && (
        <ConfirmDialog
          title={t("teams.deleteTitle")}
          description={t("teams.deleteDesc", { name: team.name })}
          confirmLabel={t("teams.deleteConfirm")}
          danger
          icon={<Trash size={16} />}
          loading={deleteTeam.isPending}
          onConfirm={() => void confirmDelete()}
          onCancel={close}
        />
      )}
    </div>
  );
}
