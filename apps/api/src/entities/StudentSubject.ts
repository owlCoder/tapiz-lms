import {
  Entity, PrimaryGeneratedColumn, ManyToOne,
  CreateDateColumn, JoinColumn, Unique,
} from "typeorm";
import { Student } from "./Student";
import { Subject } from "./Subject";

@Entity("student_subjects")
@Unique(["student", "subject"])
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
