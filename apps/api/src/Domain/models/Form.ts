import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Assistant } from './Assistant';
import { FormQuestion } from './FormQuestion';
import { FormResponse } from './FormResponse';

@Entity('forms')
export class Form {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ name: 'publicToken', type: 'varchar', length: 64, unique: true })
  publicToken!: string;

  @Column({ name: 'isActive', type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ name: 'openAt', type: 'timestamptz', nullable: true })
  openAt!: Date | null;

  @Column({ name: 'closeAt', type: 'timestamptz', nullable: true })
  closeAt!: Date | null;

  @Column({ name: 'assistant_id', type: 'int' })
  assistantId!: number;

  @CreateDateColumn({ name: 'createdAt', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updatedAt', type: 'timestamptz' })
  updatedAt!: Date;

  @JoinColumn({ name: 'assistant_id' })
  assistant!: Assistant;

  @OneToMany(() => FormQuestion, question => question.form, { cascade: true })
  questions!: FormQuestion[];

  @OneToMany(() => FormResponse, response => response.form)
  responses!: FormResponse[];
}
