export interface SubjectTemplateCopyOptions {
  copySyllabus?: boolean;
  copyScoreSheet?: boolean;
  copyQuizzes?: boolean;
  copyForms?: boolean;
  copyMaterials?: boolean;
  copyPostTemplates?: boolean;
  shiftDeadlines?: boolean;
}

export interface SubjectTemplatePreview {
  syllabusWeeks: number;
  scoreSheets: number;
  scoreColumns: number;
  quizzes: number;
  forms: number;
  materials: number;
  postTemplates: number;
  assistants: number;
  /** The relative date adjustment from the template to the target academic year. */
  deadlineShiftDays: number;
}

export interface SubjectTemplateCopyResult {
  copiedSyllabusWeekCount: number;
  copiedSheetCount: number;
  copiedQuizCount: number;
  copiedFormCount: number;
  copiedMaterialCount: number;
  copiedPostTemplateCount: number;
  clonedColumnCount: number;
}
