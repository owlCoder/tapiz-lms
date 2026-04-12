import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index,
} from "typeorm";

@Entity("assistants")
@Index("idx_assistants_email", ["email"])
export class Assistant {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true, length: 150 })
  email!: string;

  @Column()
  passwordHash!: string;

  @Column({ length: 100 })
  firstName!: string;

  @Column({ length: 100 })
  lastName!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ type: "timestamptz", nullable: true, default: null })
  lastLoginAt!: Date | null;

  @Column({ default: false })
  twoFactorEnabled!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
