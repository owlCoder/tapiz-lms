/** One member of a project team, as read from `project_team_members` + `students`. */
export interface TeamMemberDto {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: number;
  enrollmentYear: number;
  smer: string;
  joinedAt: Date;
}

/** One project team (`project_teams` row) with its members. */
export interface TeamDto {
  id: number;
  subjectId: number;
  name: string;
  scoreColumnId: number | null;
  createdAt: Date;
  members: TeamMemberDto[];
}

export interface RandomizeTeamsDto {
  /** Target members per team; used when `teamCount` is not given. Defaults to 3. */
  teamSize?: number;
  /** Explicit number of teams to spread unassigned students across (overrides `teamSize`). */
  teamCount?: number;
  /** Name prefix for generated teams; numbering continues after existing teams. */
  namePrefix?: string;
}
