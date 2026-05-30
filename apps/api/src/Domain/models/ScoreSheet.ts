import { Assistant } from "./Assistant";
import { Subject } from "./Subject";
import { ScoreColumn } from "./ScoreColumn";
import { ScoreRow } from "./ScoreRow";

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
