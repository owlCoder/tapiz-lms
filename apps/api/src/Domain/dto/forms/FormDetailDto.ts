import { FormQuestionDto } from "./FormQuestionDto";

export interface FormDetailDto {
    id: number;
    title: string;
    description: string | null;
    publicToken: string;
    isActive: boolean;
    openAt: Date | null;
    closeAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    questions: FormQuestionDto[];
}
