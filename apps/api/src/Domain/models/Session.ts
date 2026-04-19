import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  OneToMany, ManyToOne, JoinColumn, Index,
} from "typeorm";
import { Attendance } from "./Attendance";
import { Subject } from "./Subject";
import { SessionType } from "../../types";

@Entity("sessions")
@Index("idx_sessions_qr_token", ["qrToken"])
@Index("idx_sessions_subject_number", ["subject", "sessionNumber"])
@Index("idx_sessions_active_expires", ["subject", "isActive", "qrExpiresAt"], { where: `"isActive" = TRUE` })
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

  @Column({type: "varchar", length: 50, default: "Računarske vežbe" })
  sessionType!: SessionType;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Subject, (s) => s.sessions, { nullable: false })
  @JoinColumn({ name: "subject_id" })
  subject!: Subject;

  @OneToMany(() => Attendance, (a) => a.session)
  attendances!: Attendance[];
}
