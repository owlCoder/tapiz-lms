export class DocumentFolder {
  id!: number;
  subject_id!: number;
  parent_id!: number | null;
  name!: string;
  assistant_id!: number;
  sort_order!: number;
  createdAt!: Date;
  updatedAt!: Date;
}
