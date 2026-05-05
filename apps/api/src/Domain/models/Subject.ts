import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, OneToMany, JoinColumn, Index,
} from "typeorm";
import { Assistant } from "./Assistant";
import { Session } from "./Session";
import { StudentSubject } from "./StudentSubject";
import { SubjectAssistant } from "./SubjectAssistant";

@Entity("subjects")
@Index("idx_subjects_assistant_active", ["assistant", "isActive"], { where: `"isActive" = TRUE` })
@Index("idx_subjects_sort_order", ["assistant", "sortOrder"])
export class Subject {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 200 })
  name!: string;

  @Column({ length: 20 })
  code!: string;

  @Column({ name: "academic_year", length: 9, default: "" })
  academicYear!: string;

  @Column({ name: "sort_order", default: 0 })
  sortOrder!: number;

  @Column({ default: 5 })
  absenceThreshold!: number;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ default: false })
  allowSelfEnrollment!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Assistant, { nullable: false })
  @JoinColumn({ name: "assistant_id" })
  assistant!: Assistant;

  @OneToMany(() => Session, (s) => s.subject)
  sessions!: Session[];

  @OneToMany(() => StudentSubject, (ss) => ss.subject)
  studentSubjects!: StudentSubject[];

  @OneToMany(() => SubjectAssistant, (sa) => sa.subject)
  subjectAssistants!: SubjectAssistant[];
}
