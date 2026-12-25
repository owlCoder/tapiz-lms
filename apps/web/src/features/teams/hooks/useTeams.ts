import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { teamService } from "@tapizlabs/sdk/teams";
import type { RandomizeTeamsPayload } from "@tapizlabs/sdk/teams";

export const teamKeys = {
  bySubject: (subjectId: number) => ["teams", "subject", subjectId] as const,
  myTeam: (subjectId: number) => ["teams", "my", subjectId] as const,
};

export function useTeams(subjectId: number | null) {
  return useQuery({
    queryKey: teamKeys.bySubject(subjectId!),
    queryFn: () => teamService.list(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

export function useMyTeam(subjectId: number | null) {
  return useQuery({
    queryKey: teamKeys.myTeam(subjectId!),
    queryFn: () => teamService.myTeam(subjectId!).then((r) => r.data),
    enabled: subjectId !== null,
  });
}

function useInvalidateTeams(subjectId: number) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: teamKeys.bySubject(subjectId) });
}

export function useCreateTeam(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: ({ name, scoreColumnId }: { name: string; scoreColumnId?: number | null }) =>
      teamService.create(subjectId, name, scoreColumnId),
    onSuccess: invalidate,
  });
}

export function useRenameTeam(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: ({ teamId, name }: { teamId: number; name: string }) => teamService.rename(teamId, name),
    onSuccess: invalidate,
  });
}

export function useUpdateTeam(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: ({ teamId, data }: { teamId: number; data: { name?: string; scoreColumnId?: number | null } }) =>
      teamService.update(teamId, data),
    onSuccess: invalidate,
  });
}

export function useDeleteTeam(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: (teamId: number) => teamService.delete(teamId),
    onSuccess: invalidate,
  });
}

export function useAddTeamMember(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: ({ teamId, studentId }: { teamId: number; studentId: number }) =>
      teamService.addMember(teamId, studentId),
    onSuccess: invalidate,
  });
}

export function useAddTeamMembersBulk(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: ({ teamId, studentIds }: { teamId: number; studentIds: number[] }) =>
      teamService.addMembersBulk(teamId, studentIds).then((r) => r.data),
    onSuccess: invalidate,
  });
}

export function useRemoveTeamMember(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: ({ teamId, studentId }: { teamId: number; studentId: number }) =>
      teamService.removeMember(teamId, studentId),
    onSuccess: invalidate,
  });
}

export function useRandomizeTeams(subjectId: number) {
  const invalidate = useInvalidateTeams(subjectId);
  return useMutation({
    mutationFn: (payload: RandomizeTeamsPayload) => teamService.randomize(subjectId, payload),
    onSuccess: invalidate,
  });
}
