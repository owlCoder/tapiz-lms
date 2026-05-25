import { Assistant } from "@Domain/models/Assistant";
import { Subject } from "@Domain/models/Subject";
import { ScoreColumn } from "@Domain/models/ScoreColumn";
import { ScoreRow } from "@Domain/models/ScoreRow";

export class ScoreSheet {
  id!: number;
  name!: string;
  academicYear!: string;
  isActive!: boolean;
  isLocked!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
  subject!: Subject;
  assistant!: Assistant;
  columns!: ScoreColumn[];
  rows!: ScoreRow[];
}
