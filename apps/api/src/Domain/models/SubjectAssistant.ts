import {
  Entity, PrimaryGeneratedColumn, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from "typeorm";
import { Subject } from "./Subject";
import { Assistant } from "./Assistant";

@Entity("subject_assistants")
@Index("idx_subject_assistants_lookup", ["subject", "assistant"])
export class SubjectAssistant {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Subject, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "subject_id" })
  subject!: Subject;

  @ManyToOne(() => Assistant, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "assistant_id" })
  assistant!: Assistant;

  @CreateDateColumn({ name: "assignedAt" })
  assignedAt!: Date;
}
