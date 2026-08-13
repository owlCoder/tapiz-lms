export class ActivitySubmission {
  id!: number;
  activity_id!: number;
  student_id!: number;
  score!: number | null;
  comment!: string | null;
  submittedAt!: Date;
  updatedAt!: Date;
}
