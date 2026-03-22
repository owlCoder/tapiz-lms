import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, OneToMany, JoinColumn, Index,
} from "typeorm";
import { Assistant } from "./Assistant";
import { Subject } from "./Subject";
import { ScoreColumn } from "./ScoreColumn";
import { ScoreRow } from "./ScoreRow";

@Entity("score_sheets")
@Index("idx_score_sheets_subject", ["subject"])
export class ScoreSheet {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 200 })
  name!: string;

  @Column({ length: 20 })
  academicYear!: string; // e.g. "2025-2026"

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @ManyToOne(() => Subject, { nullable: false })
  @JoinColumn({ name: "subject_id" })
  subject!: Subject;

  @ManyToOne(() => Assistant, { nullable: false })
  @JoinColumn({ name: "assistant_id" })
  assistant!: Assistant;

  @OneToMany(() => ScoreColumn, (c) => c.sheet, { cascade: true })
  columns!: ScoreColumn[];

  @OneToMany(() => ScoreRow, (r) => r.sheet, { cascade: true })
  rows!: ScoreRow[];
}
