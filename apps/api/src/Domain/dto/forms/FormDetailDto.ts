import { FormQuestionDto } from "./FormQuestionDto";

export interface FormDetailDto {
    id: number;
    title: string;
    description: string | null;
    publicToken: string;
    slug: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    questions: FormQuestionDto[];
}