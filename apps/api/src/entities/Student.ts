import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany, Index,
} from "typeorm";
import { Attendance } from "./Attendance";
import { StudentSubject } from "./StudentSubject";

@Entity("students")
@Index("idx_students_email", ["email"])
@Index("idx_students_index_number", ["indexNumber"])
@Index("idx_students_is_active", ["isActive"])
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

  @Column({ default: true })
  isActive!: boolean;

  @Column({ default: false })
  twoFactorEnabled!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  // NO eager — explicit joins only to avoid pg DeprecationWarning
  @OneToMany(() => Attendance, (a) => a.student)
  attendances!: Attendance[];

  @OneToMany(() => StudentSubject, (ss) => ss.student)
  studentSubjects!: StudentSubject[];
}
