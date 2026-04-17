import {
  Entity, PrimaryGeneratedColumn, ManyToOne,
  CreateDateColumn, JoinColumn, Unique, Index,
} from "typeorm";
import { Student } from "./Student";
import { Subject } from "./Subject";

@Entity("student_subjects")
@Unique(["student", "subject"])
@Index("idx_student_subjects_subject_student", ["subject", "student"])
@Index("idx_student_subjects_student_id", ["student"])
@Index("idx_student_subjects_enrolled", ["subject", "enrolledAt"])
export class StudentSubject {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Student, (s) => s.studentSubjects, { nullable: false })
  @JoinColumn({ name: "student_id" })
  student!: Student;

  @ManyToOne(() => Subject, (s) => s.studentSubjects, { nullable: false })
  @JoinColumn({ name: "subject_id" })
  subject!: Subject;

  @CreateDateColumn()
  enrolledAt!: Date;
}
