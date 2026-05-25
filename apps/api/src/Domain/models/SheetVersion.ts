import { ScoreSheet } from "@Domain/models/ScoreSheet";
import { Assistant } from "@Domain/models/Assistant";

export class SheetVersion {
  id!: number;
  label!: string;
  snapshot!: object | object[];
  parentVersionId?: number;
  isFullSnapshot: boolean = true;
  createdAt!: Date;
  sheet!: ScoreSheet;
  assistant!: Assistant;
  createdByName?: string;
}
