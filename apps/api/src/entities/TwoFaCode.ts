import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("twofa_codes")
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