import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  OneToMany, ManyToOne, JoinColumn, Index,
} from "typeorm";
import { Attendance } from "./Attendance";
import { Subject } from "./Subject";

@Entity("sessions")
@Index("idx_sessions_subject_id", ["subject"])
@Index("idx_sessions_is_active", ["isActive"])
@Index("idx_sessions_qr_token", ["qrToken"])
export class Session {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  sessionNumber!: number;

  @Column({ length: 255 })
  qrToken!: string;

  @Column({ type: "timestamptz" })
  qrExpiresAt!: Date;

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  // Session now belongs to a Subject
  @ManyToOne(() => Subject, (s) => s.sessions, { nullable: false })
  @JoinColumn({ name: "subject_id" })
  subject!: Subject;

  // NO eager — explicit joins only to avoid pg DeprecationWarning
  @OneToMany(() => Attendance, (a) => a.session)
  attendances!: Attendance[];
}
