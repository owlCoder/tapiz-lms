import { teamsApi } from "../../client/generatedApi";

/** Wire shape of one team member (`apps/api` `teamResponses.ts`). */
export interface TeamMember {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  enrollmentYear: number;
  smer: string;
  joinedAt: string;
}

export interface Team {
  id: number;
  subjectId: number;
  name: string;
  scoreColumnId: number | null;
  createdAt: string;
  members: TeamMember[];
}

export interface RandomizeTeamsPayload {
  teamSize?: number;
  teamCount?: number;
  namePrefix?: string;
}

export interface AddTeamMembersBulkResult {
  team: Team;
  added: number[];
  duplicates: number[];
}

/**
 * Delegates to the generated `TeamsApi` client (`client/generatedApi.ts`). Methods return the
 * raw `AxiosResponse` promise (not unwrapped) — consumers call `.then(r => r.data)` themselves,
 * matching every other resource facade.
 */
export const teamService = {
  list: (subjectId: number) => teamsApi.teamList(subjectId),
  create: (subjectId: number, name: string, scoreColumnId?: number | null) =>
    teamsApi.teamCreate(subjectId, { name, scoreColumnId }),
  rename: (teamId: number, name: string) => teamsApi.teamRename(teamId, { name }),
  update: (teamId: number, data: { name?: string; scoreColumnId?: number | null }) =>
    teamsApi.teamRename(teamId, data),
  delete: (teamId: number) => teamsApi.teamDelete(teamId),
  addMember: (teamId: number, studentId: number) => teamsApi.teamAddMember(teamId, { studentId }),
  addMembersBulk: (teamId: number, studentIds: number[]) => teamsApi.teamAddMembersBulk(teamId, { studentIds }),
  removeMember: (teamId: number, studentId: number) => teamsApi.teamRemoveMember(teamId, studentId),
  randomize: (subjectId: number, payload: RandomizeTeamsPayload) => teamsApi.teamRandomize(subjectId, payload),
  myTeam: (subjectId: number) => teamsApi.teamMyTeam(subjectId),
};
