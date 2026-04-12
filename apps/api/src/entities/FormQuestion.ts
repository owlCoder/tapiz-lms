import {
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Entity,
} from 'typeorm';
import { Form } from './Form';
import { QuestionOptions } from '../Domain/dto/forms/FormQuestionDto';

@Entity('form_questions')
export class FormQuestion {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'form_id', type: 'int' })
  formId!: number;

  @Column({ type: 'varchar', length: 300 })
  label!: string;

  @Column({ type: 'varchar', length: 20, default: 'text' })
  type!: string;

  @Column({ type: 'boolean', default: false })
  required!: boolean;

  @Column({ type: 'json', nullable: true })
  options!: QuestionOptions;

  @Column({ type: 'int', default: 0 })
  position!: number;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => Form, form => form.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form!: Form;
}
