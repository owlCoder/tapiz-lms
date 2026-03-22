import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index,
} from "typeorm";
import { ScoreSheet } from "./ScoreSheet";

export type ColumnType = "text" | "number" | "formula";

@Entity("score_columns")
@Index("idx_score_columns_sheet", ["sheet"])
export class ScoreColumn {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 100 })
  name!: string;

  @Column({ length: 20, default: "number" })
  type!: ColumnType;

  // For formula columns: e.g. "SUM(col1,col2)" or "col1+col2*0.5"
  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  formula!: string | null;

  @Column({ default: 0 })
  position!: number;

  // Max points for number columns (optional, for stats)
  @Column({ type: "double precision", nullable: true, default: null })
  maxPoints!: number | null;

  @Column({ default: false })
  isHidden!: boolean;

  @ManyToOne(() => ScoreSheet, (s) => s.columns, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "sheet_id" })
  sheet!: ScoreSheet;
}
