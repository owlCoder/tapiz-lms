import { FormQuestionDto } from "./FormQuestionDto";

export interface FormDetailDto {
    id: number;
    assistantId: number;
    title: string;
    description: string | null;
    publicToken: string;
    isActive: boolean;
    isResultsPublic: boolean;
    openAt: Date | null;
    closeAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    questions: FormQuestionDto[];
}
