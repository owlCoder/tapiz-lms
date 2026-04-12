import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  OneToMany, JoinColumn, Index,
} from "typeorm";
import { ScoreSheet } from "./ScoreSheet";
import { ScoreCell } from "./ScoreCell";

@Entity("score_rows")
@Index("idx_score_rows_sheet", ["sheet"])
@Index("idx_score_rows_student_id", ["studentId"], { where: "student_id IS NOT NULL" })
export class ScoreRow {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ default: 0 })
  position!: number;

  @Column({ type: "integer", nullable: true, default: null })
  studentId!: number | null;

  @Column({ type: "varchar", length: 150, nullable: true, default: null })
  studentName!: string | null;

  @Column({ type: "varchar", length: 30, nullable: true, default: null })
  indexNumber!: string | null;

  @Column({ type: "varchar", length: 20, nullable: true, default: null })
  transferredFromYear!: string | null;

  @ManyToOne(() => ScoreSheet, (s) => s.rows, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "sheet_id" })
  sheet!: ScoreSheet;

  @OneToMany(() => ScoreCell, (c) => c.row, { cascade: true })
  cells!: ScoreCell[];
}
