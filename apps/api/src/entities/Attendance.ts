import {
  Entity, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn,
  JoinColumn, Unique, Index,
} from "typeorm";
import { Student } from "./Student";
import { Session } from "./Session";

@Entity("attendances")
@Unique(["student", "session"])
@Index("idx_attendances_student_id", ["student"])
@Index("idx_attendances_session_id", ["session"])
export class Attendance {
  @PrimaryGeneratedColumn()
  id!: number;

  // NO eager — explicit joins via relations: [] to avoid pg DeprecationWarning
  @ManyToOne(() => Student, (s) => s.attendances, { nullable: false })
  @JoinColumn({ name: "student_id" })
  student!: Student;

  @ManyToOne(() => Session, (s) => s.attendances, { nullable: false })
  @JoinColumn({ name: "session_id" })
  session!: Session;

  @CreateDateColumn()
  recordedAt!: Date;
}
