import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from "typeorm";
import { ScoreSheet } from "./ScoreSheet";
import { Assistant } from "./Assistant";

@Entity("sheet_versions")
@Index("idx_sheet_versions_sheet", ["sheet", "createdAt"])
export class SheetVersion {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 200 })
  label!: string;

  @Column({ type: "jsonb" })
  snapshot!: object;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => ScoreSheet, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "sheet_id" })
  sheet!: ScoreSheet;

  @ManyToOne(() => Assistant, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "assistant_id" })
  assistant!: Assistant;
}
