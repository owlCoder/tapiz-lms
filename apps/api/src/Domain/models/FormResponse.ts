import {
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Entity,
} from 'typeorm';
import { Form } from './Form';

@Entity('form_responses')
export class FormResponse {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'form_id', type: 'int' })
  formId!: number;

  @Column({ type: 'jsonb', default: {} })
  answers!: Record<string, string | string[]>;

  @CreateDateColumn({ name: 'submittedAt', type: 'timestamptz' })
  submittedAt!: Date;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip!: string | null;

  @ManyToOne(() => Form, form => form.responses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form!: Form;
}
