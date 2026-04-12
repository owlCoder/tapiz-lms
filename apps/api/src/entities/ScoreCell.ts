import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index, Unique,
} from "typeorm";
import { ScoreRow } from "./ScoreRow";
import { ScoreColumn } from "./ScoreColumn";

@Entity("score_cells")
@Unique(["row", "column"])
@Index("idx_score_cells_row", ["row"])
@Index("idx_score_cells_row_col", ["row", "column"], { unique: true })
export class ScoreCell {
  @PrimaryGeneratedColumn()
  id!: number;

  // Stored as text; numbers parsed on read
  @Column({ type: "varchar", length: 500, nullable: true, default: null })
  value!: string | null;

  @ManyToOne(() => ScoreRow, (r) => r.cells, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "row_id" })
  row!: ScoreRow;

  @ManyToOne(() => ScoreColumn, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "column_id" })
  column!: ScoreColumn;
}
