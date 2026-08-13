import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { quizService } from "@tapizlabs/sdk/knowledge";
import type { QuizTeamWindowListDto } from "@tapizlabs/sdk/contracts";
import { useTeams } from "../../../../../teams";
import { qk } from "../../../../../../shared/queryKeys";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../../../../utils/date";

/** One row in the editor: a team, plus the draft window the assistant is typing for it. */
export interface TeamWindowRow {
  teamId: number;
  teamName: string;
  /** `true` when this team currently has its own window on the server. */
  hasOverride: boolean;
  /** `datetime-local` input values, empty string meaning "no bound". */
  opensAt: string;
  closesAt: string;
}

/**
 * Per-team quiz availability windows (#52).
 *
 * The editor loads the quiz's existing overrides and the subject's teams together, then merges them
 * into one row per team so a team with no override still shows an (empty) editable row. Saving a
 * row sends BOTH bounds — the API replaces a team's window wholesale rather than patching one
 * bound, so a partial send would be meaningless.
 */
export function useQuizAvailabilityManager(quizId: number | null, subjectId: number) {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<number, { opensAt: string; closesAt: string }>>({});
  const [savingTeamId, setSavingTeamId] = useState<number | null>(null);

  const { data: availability, isLoading: isLoadingWindows } = useQuery<QuizTeamWindowListDto>({
    queryKey: qk.quizAvailability(quizId ?? 0),
    queryFn: () => quizService.listAvailability(quizId!).then((response) => response.data),
    enabled: !!quizId,
  });

  // Reuses the teams feature's own query rather than re-fetching the same list under a second key,
  // so creating or renaming a team elsewhere invalidates this editor too.
  const { data: teams = [], isLoading: isLoadingTeams } = useTeams(quizId ? subjectId : null);

  const rows = useMemo<TeamWindowRow[]>(() => {
    const overrideByTeam = new Map(
      (availability?.overrides ?? []).map((override) => [override.teamId, override]),
    );
    return teams.map((team) => {
      const override = overrideByTeam.get(team.id);
      const draft = drafts[team.id];
      return {
        teamId: team.id,
        teamName: team.name,
        hasOverride: !!override,
        opensAt: draft?.opensAt ?? isoToLocalDatetimeInput(override?.opensAt),
        closesAt: draft?.closesAt ?? isoToLocalDatetimeInput(override?.closesAt),
      };
    });
  }, [teams, availability, drafts]);

  const setRowValue = (teamId: number, field: "opensAt" | "closesAt", value: string) => {
    setDrafts((current) => {
      const existing = current[teamId] ?? {
        opensAt: rows.find((row) => row.teamId === teamId)?.opensAt ?? "",
        closesAt: rows.find((row) => row.teamId === teamId)?.closesAt ?? "",
      };
      return { ...current, [teamId]: { ...existing, [field]: value } };
    });
  };

  const clearDraft = (teamId: number) => {
    setDrafts((current) => {
      const next = { ...current };
      delete next[teamId];
      return next;
    });
  };

  const invalidate = () => {
    if (quizId) queryClient.invalidateQueries({ queryKey: qk.quizAvailability(quizId) });
  };

  const saveMutation = useMutation({
    mutationFn: ({ teamId, opensAt, closesAt }: { teamId: number; opensAt: string; closesAt: string }) =>
      quizService.setTeamAvailability(quizId!, teamId, {
        opensAt: localDatetimeToIso(opensAt),
        closesAt: localDatetimeToIso(closesAt),
      }),
    onSuccess: (_data, variables) => {
      clearDraft(variables.teamId);
      invalidate();
    },
    onSettled: () => setSavingTeamId(null),
  });

  const clearMutation = useMutation({
    mutationFn: (teamId: number) => quizService.clearTeamAvailability(quizId!, teamId),
    onSuccess: (_data, teamId) => {
      clearDraft(teamId);
      invalidate();
    },
    onSettled: () => setSavingTeamId(null),
  });

  const saveRow = (row: TeamWindowRow) => {
    setSavingTeamId(row.teamId);
    saveMutation.mutate({ teamId: row.teamId, opensAt: row.opensAt, closesAt: row.closesAt });
  };

  const clearRow = (row: TeamWindowRow) => {
    setSavingTeamId(row.teamId);
    clearMutation.mutate(row.teamId);
  };

  /** A row is dirty when the assistant has typed something that differs from what is stored. */
  const isDirty = (row: TeamWindowRow) => !!drafts[row.teamId];

  const errorMessage = saveMutation.error || clearMutation.error
    ? ((saveMutation.error ?? clearMutation.error) as Error).message
    : null;

  return {
    rows,
    globalOpensAt: availability?.globalOpensAt ?? null,
    globalClosesAt: availability?.globalClosesAt ?? null,
    isLoading: isLoadingWindows || isLoadingTeams,
    savingTeamId,
    setRowValue,
    saveRow,
    clearRow,
    isDirty,
    errorMessage,
  };
}
