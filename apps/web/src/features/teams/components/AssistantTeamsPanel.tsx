import { useMemo, useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useTranslation } from "react-i18next";
import type { Team } from "@tapizlabs/sdk/teams";
import { Button, ConfirmDialog, EmptyState, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { DeferredPanel } from "../../../shared/components/overlays/DeferredPanel";
import { useSubjectStudents } from "../../subjects";
import {
  useAddTeamMembersBulk, useDeleteTeam, useRemoveTeamMember, useRenameTeam, useTeams,
} from "../hooks/useTeams";
import { TeamCard } from "./TeamCard";
import { NewTeamPanel } from "./NewTeamPanel";
import { RandomizeTeamsModal } from "./RandomizeTeamsModal";
import { AddTeamMembersPanel } from "./AddTeamMembersPanel";

interface AssistantTeamsPanelProps {
  subjectId: number;
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function AssistantTeamsPanel({ subjectId, createOpen, onCreateOpenChange }: AssistantTeamsPanelProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const [internalShowNewTeam, setInternalShowNewTeam] = useState(false);
  const [showRandomize, setShowRandomize] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Team | null>(null);
  const [addMembersTeam, setAddMembersTeam] = useState<Team | null>(null);

  const { data: teams = [], isLoading } = useTeams(subjectId);
  const { data: enrolledStudents = [] } = useSubjectStudents(subjectId);

  const renameTeam = useRenameTeam(subjectId);
  const deleteTeam = useDeleteTeam(subjectId);
  const addMembersBulk = useAddTeamMembersBulk(subjectId);
  const removeMember = useRemoveTeamMember(subjectId);
  const showNewTeam = createOpen ?? internalShowNewTeam;
  const setShowNewTeam = onCreateOpenChange ?? setInternalShowNewTeam;

  const assignedStudentIds = useMemo(
    () => new Set(teams.flatMap((team) => team.members.map((m) => m.studentId))),
    [teams],
  );
  const unassignedCount = enrolledStudents.filter((e) => !assignedStudentIds.has(e.student.id)).length;

  const onApiError = (err: unknown, fallbackKey: string) =>
    showToast(resolveApiError(err, t(fallbackKey)), false);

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
      <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="secondary"
          icon={<Icon.Repeat size={15} />}
          disabled={unassignedCount === 0}
          onClick={() => setShowRandomize(true)}
          title={unassignedCount === 0 ? t("teams.randomize.noUnassigned") : undefined}
        >
          {t("teams.randomize.button", { count: unassignedCount })}
        </Button>
        <span className="text-sm text-txt-3">
          <strong className="text-primary-300">{teams.length}</strong> {t("teamsPage.title")}
        </span>
      </Surface>

      {isLoading && (
        <PageLoadingState />
      )}

      {!isLoading && teams.length === 0 && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState glyph="people" icon={<Icon.Users size={22} />} title={t("teams.emptyTitle")} description={t("teams.emptyBody")} size="large" surface={false} />
        </Surface>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {teams.map((team) => (
          <TeamCard
            key={team.id}
            subjectId={subjectId}
            team={team}
            hasUnassigned={unassignedCount > 0}
            onRename={(name) => renameTeam.mutate({ teamId: team.id, name }, { onError: (err) => onApiError(err, "teams.renameError") })}
            onDelete={() => setConfirmDelete(team)}
            onOpenAddMembers={() => setAddMembersTeam(team)}
            onRemoveMember={(studentId) => removeMember.mutate({ teamId: team.id, studentId }, { onError: (err) => onApiError(err, "teams.removeMemberError") })}
          />
        ))}
      </div>

      <DeferredPanel value={showNewTeam ? true : null}>
        {(_value, open) => (
          <NewTeamPanel
            subjectId={subjectId}
            isOpen={open}
            onDone={(ok) => {
              setShowNewTeam(false);
              if (ok) showToast(t("teams.createPanel.success"), true);
            }}
          />
        )}
      </DeferredPanel>

      <DeferredPanel value={showRandomize ? true : null}>
        {(_value, open) => (
          <RandomizeTeamsModal
            subjectId={subjectId}
            unassignedCount={unassignedCount}
            isOpen={open}
            onDone={(ok) => {
              setShowRandomize(false);
              if (ok) showToast(t("teams.randomize.success"), true);
            }}
          />
        )}
      </DeferredPanel>

      <DeferredPanel value={addMembersTeam}>
        {(team, open) => (
          <AddTeamMembersPanel
            team={team}
            unassigned={enrolledStudents.filter((e) => !assignedStudentIds.has(e.student.id))}
            isOpen={open}
            isPending={addMembersBulk.isPending}
            onClose={() => setAddMembersTeam(null)}
            onConfirm={(studentIds) => {
              addMembersBulk.mutate(
                { teamId: team.id, studentIds },
                {
                  onSuccess: () => {
                    showToast(t("teams.addMembers.success"), true);
                    setAddMembersTeam(null);
                  },
                  onError: (err) => onApiError(err, "teams.addMemberError"),
                },
              );
            }}
          />
        )}
      </DeferredPanel>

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
