import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
} from "typeorm";

@Entity("assistants")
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

  @Column({ name: "twoFactorMethod", length: 10, default: "email" })
  twoFactorMethod!: string;

  @Column({ name: "totpSecret", type: "text", nullable: true, default: null })
  totpSecret!: string | null;

  @Column({ name: "totpRecoveryCodes", type: "text", nullable: true, default: null })
  totpRecoveryCodes!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
