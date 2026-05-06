import { ScoreSheet } from "./ScoreSheet";
import { Assistant } from "./Assistant";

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
