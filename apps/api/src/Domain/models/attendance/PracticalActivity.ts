export class PracticalActivity {
  id!: number;
  subject_id!: number;
  assistant_id!: number;
  title!: string;
  activityType!: string;
  description!: string;
  visibleFrom!: Date | null;
  uploadsOpenAt!: Date | null;
  uploadsCloseAt!: Date | null;
  allowedMimeTypes!: string[];
  maxFileSizeMb!: number;
  scoreColumnId!: number | null;
  createdAt!: Date;
  updatedAt!: Date;
}
