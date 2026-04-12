import { FormQuestionDto } from "./FormQuestionDto";

export interface FormDetailDto {
    id: number;
    title: string;
    description: string | null;
    publicToken: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    questions: FormQuestionDto[];
}
