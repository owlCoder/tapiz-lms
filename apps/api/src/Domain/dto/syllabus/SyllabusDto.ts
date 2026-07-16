/** Wire/domain shape of one syllabus week (`syllabus_weeks` row). */
export interface SyllabusWeekDto {
  id: number;
  subjectId: number;
  weekNumber: number;
  title: string;
  description: string;
  materialIds: number[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSyllabusWeekDto {
  weekNumber: number;
  title: string;
  description?: string;
  materialIds?: number[];
}

export interface UpdateSyllabusWeekDto {
  weekNumber?: number;
  title?: string;
  description?: string;
  materialIds?: number[];
}
