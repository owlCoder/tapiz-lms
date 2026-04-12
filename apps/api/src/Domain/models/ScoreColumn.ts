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

  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  formula!: string | null;

  @Column({ default: 0 })
  position!: number;

  @Column({ type: "double precision", nullable: true, default: null })
  maxPoints!: number | null;

  @Column({ default: false })
  isHidden!: boolean;

  @ManyToOne(() => ScoreSheet, (s) => s.columns, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "sheet_id" })
  sheet!: ScoreSheet;
}
