import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany, Index,
} from "typeorm";
import { Attendance } from "./Attendance";
import { StudentSubject } from "./StudentSubject";

@Entity("students")
@Index("idx_students_index_number", ["indexNumber"])
export class Student {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 10, default: "PR" })
  smer!: string;

  @Column({ unique: true })
  indexNumber!: number;

  @Column()
  enrollmentYear!: number;

  @Column({ length: 100 })
  lastName!: string;

  @Column({ length: 100 })
  firstName!: string;

  @Column({ unique: true, length: 150 })
  email!: string;

  @Column()
  passwordHash!: string;

  @Column({ type: "smallint", nullable: true, default: null })
  grupa!: number | null;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ default: false })
  twoFactorEnabled!: boolean;

  @Column({ name: "twoFactorMethod", length: 10, default: "email" })
  twoFactorMethod!: string;

  @Column({ name: "totpSecret", type: "text", nullable: true, default: null })
  totpSecret!: string | null;

  @Column({ name: "totpRecoveryCodes", type: "text", nullable: true, default: null })
  totpRecoveryCodes!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @OneToMany(() => Attendance, (a) => a.student)
  attendances!: Attendance[];

  @OneToMany(() => StudentSubject, (ss) => ss.student)
  studentSubjects!: StudentSubject[];
}
