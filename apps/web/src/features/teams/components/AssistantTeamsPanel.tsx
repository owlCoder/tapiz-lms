import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Team } from "@tapizlabs/sdk/teams";
import { Button, ConfirmDialog, EmptyState, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useSubjectStudents } from "../../subjects";
import {
  useAddTeamMember, useCreateTeam, useDeleteTeam, useRemoveTeamMember, useRenameTeam, useTeams,
} from "../hooks/useTeams";
import { TeamCard } from "./TeamCard";
import { RandomizeTeamsModal } from "./RandomizeTeamsModal";

interface AssistantTeamsPanelProps {
  subjectId: number;
}

export function AssistantTeamsPanel({ subjectId }: AssistantTeamsPanelProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const [newTeamName, setNewTeamName] = useState("");
  const [showRandomize, setShowRandomize] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Team | null>(null);

  const { data: teams = [], isLoading } = useTeams(subjectId);
  const { data: enrolledStudents = [] } = useSubjectStudents(subjectId);

  const createTeam = useCreateTeam(subjectId);
  const renameTeam = useRenameTeam(subjectId);
  const deleteTeam = useDeleteTeam(subjectId);
  const addMember = useAddTeamMember(subjectId);
  const removeMember = useRemoveTeamMember(subjectId);

  const assignedStudentIds = useMemo(
    () => new Set(teams.flatMap((team) => team.members.map((m) => m.studentId))),
    [teams],
  );
  const unassignedCount = enrolledStudents.filter((e) => !assignedStudentIds.has(e.student.id)).length;

  const onApiError = (err: unknown, fallbackKey: string) =>
    showToast(resolveApiError(err, t(fallbackKey)), false);

  const handleCreate = () => {
    const name = newTeamName.trim();
    if (!name) return;
    createTeam.mutate(name, {
      onSuccess: () => setNewTeamName(""),
      onError: (err) => onApiError(err, "teams.createError"),
    });
  };

  const handleDeleteConfirm = () => {
    if (!confirmDelete) return;
    deleteTeam.mutate(confirmDelete.id, {
      onSuccess: () => {
        showToast(t("teams.deleteSuccess"), true);
        setConfirmDelete(null);
      },
      onError: (err) => {
        onApiError(err, "teams.deleteError");
        setConfirmDelete(null);
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
            placeholder={t("teams.newTeamPlaceholder")}
            maxLength={100}
            className="w-56 border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300"
          />
          <Button variant="secondary" icon={<Icon.Plus size={15} />} loading={createTeam.isPending} disabled={!newTeamName.trim()} onClick={handleCreate}>
            {t("teams.newTeam")}
          </Button>
        </div>
        <Button
          variant="primary"
          icon={<Icon.Repeat size={15} />}
          disabled={unassignedCount === 0}
          onClick={() => setShowRandomize(true)}
          title={unassignedCount === 0 ? t("teams.randomize.noUnassigned") : undefined}
        >
          {t("teams.randomize.button", { count: unassignedCount })}
        </Button>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      )}

      {!isLoading && teams.length === 0 && (
        <EmptyState icon={<Icon.Users size={22} />} message={t("teams.empty")} />
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {teams.map((team) => (
          <TeamCard
            key={team.id}
            team={team}
            enrolledStudents={enrolledStudents}
            assignedStudentIds={assignedStudentIds}
            onRename={(name) => renameTeam.mutate({ teamId: team.id, name }, { onError: (err) => onApiError(err, "teams.renameError") })}
            onDelete={() => setConfirmDelete(team)}
            onAddMember={(studentId) => addMember.mutate({ teamId: team.id, studentId }, { onError: (err) => onApiError(err, "teams.addMemberError") })}
            onRemoveMember={(studentId) => removeMember.mutate({ teamId: team.id, studentId }, { onError: (err) => onApiError(err, "teams.removeMemberError") })}
          />
        ))}
      </div>

      {showRandomize && (
        <RandomizeTeamsModal
          subjectId={subjectId}
          unassignedCount={unassignedCount}
          isOpen={showRandomize}
          onDone={(ok) => {
            setShowRandomize(false);
            if (ok) showToast(t("teams.randomize.success"), true);
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("teams.deleteTitle")}
          description={t("teams.deleteDesc", { name: confirmDelete.name })}
          confirmLabel={t("teams.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteTeam.isPending}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
