import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from "typeorm";
import { Student } from "./Student";
import { Subject } from "./Subject";

export type NotificationType = "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | "INFO";

@Entity("notifications")
export class Notification {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Student, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "student_id" })
  student!: Student;

  @ManyToOne(() => Subject, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "subject_id" })
  subject?: Subject;

  @Column({ length: 50, default: "ABSENCE_WARNING" })
  type!: NotificationType;

  @Column({ type: "text" })
  message!: string;

  @Column({ default: false })
  isRead!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
