import { Entity, PrimaryGeneratedColumn, Column, Index } from "typeorm";

@Entity("twofa_codes")
@Index("idx_twofa_email_used_expires", ["email", "used", "expiresAt"])
export class TwoFaCode {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 150 })
  email!: string;

  @Column({ length: 6 })
  code!: string;

  @Column({ type: "timestamptz", name: "expiresAt" })
  expiresAt!: Date;

  @Column({ default: false })
  used!: boolean;

  @Column({ type: "timestamptz", name: "createdAt", default: () => "NOW()" })
  createdAt!: Date;
}
