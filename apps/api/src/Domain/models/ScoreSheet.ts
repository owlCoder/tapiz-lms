import type { Assistant } from "./Assistant";
import type { Subject } from "./Subject";
import type { ScoreColumn } from "./ScoreColumn";
import type { ScoreRow } from "./ScoreRow";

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
