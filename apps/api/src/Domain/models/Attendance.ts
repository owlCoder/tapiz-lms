import {
  Entity, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn,
  JoinColumn, Unique,
} from "typeorm";
import { Student } from "./Student";
import { Session } from "./Session";

@Entity("attendances")
@Unique(["student", "session"])
export class Attendance {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Student, (s) => s.attendances, { nullable: false })
  @JoinColumn({ name: "student_id" })
  student!: Student;

  @ManyToOne(() => Session, (s) => s.attendances, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "session_id" })
  session!: Session;

  @CreateDateColumn()
  recordedAt!: Date;
}