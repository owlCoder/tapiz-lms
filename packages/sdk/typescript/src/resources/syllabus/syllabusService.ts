import { syllabusApi } from "../../client/generatedApi";

/** Wire shape of one syllabus week (`apps/api` `syllabusResponses.ts`). */
export interface SyllabusWeek {
  id: number;
  subjectId: number;
  weekNumber: number;
  title: string;
  description: string;
  materialIds: number[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateSyllabusWeekPayload {
  weekNumber: number;
  title: string;
  description?: string;
  materialIds?: number[];
}

export type UpdateSyllabusWeekPayload = Partial<CreateSyllabusWeekPayload>;

/**
 * Delegates to the generated `SyllabusApi` client (`client/generatedApi.ts`). Methods return the
 * raw `AxiosResponse` promise (not unwrapped) — consumers call `.then(r => r.data)` themselves,
 * matching every other resource facade.
 */
export const syllabusService = {
  list: (subjectId: number) => syllabusApi.syllabusList(subjectId),
  create: (subjectId: number, payload: CreateSyllabusWeekPayload) => syllabusApi.syllabusCreate(subjectId, payload),
  update: (weekId: number, payload: UpdateSyllabusWeekPayload) => syllabusApi.syllabusUpdate(weekId, payload),
  delete: (weekId: number) => syllabusApi.syllabusDelete(weekId),
};
