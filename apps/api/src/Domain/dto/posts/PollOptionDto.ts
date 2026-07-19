export interface PollOptionDto {
  id: number;
  label: string;
  position: number;
  voteCount: number;
}

/** Poll block attached to a post's detail view. `myVote` is the option id the requesting student voted for, or null if they haven't voted (always null for assistants — votes are never listed per-student). */
export interface PollDto {
  closesAt: Date | null;
  options: PollOptionDto[];
  myVote: number | null;
}

export interface CreatePollOptionDto {
  label: string;
}
