export interface PollOptionDto {
  id: number;
  label: string;
  position: number;
  voteCount: number;
}

export interface PollDto {
  closesAt: string | null;
  options: PollOptionDto[];
  myVote: number | null;
}
