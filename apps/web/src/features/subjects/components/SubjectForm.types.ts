import type { SubjectTemplateCopyOptions, SubjectTemplatePreview } from "@stative/sdk/subjects";
import type { Subject } from "../../../shared/models/Subject";
import type { StudyProgram } from "../../facultyManager";

export interface SubjectFormProps {
  isOpen: boolean;
  mode: "create" | "edit";
  name: string;
  code: string;
  academicYear: string;
  absenceThreshold: number;
  sessionTypeLimits: Record<string, number>;
  weeklyHours: Record<string, number>;
  studyProgramId: number | null;
  studyPrograms?: StudyProgram[];
  minAttendancePct: number | null;
  qrRotateIntervalSec: number | null;
  smer?: string;
  /** Editing: how many academic years the course has, and the code they share. */
  yearCount?: number;
  originalCode?: string;
  codeForAllYears?: boolean;
  onCodeForAllYears?: (value: boolean) => void;
  loading: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onAcademicYearChange: (v: string) => void;
  onThresholdChange: (v: number) => void;
  onLimitsChange: (v: Record<string, number>) => void;
  onWeeklyHoursChange: (v: Record<string, number>) => void;
  onStudyProgramIdChange: (v: number | null) => void;
  onMinAttendancePctChange: (v: number | null) => void;
  onQrRotateIntervalSecChange: (v: number | null) => void;
  onSmerChange?: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  templateSubjects?: Subject[];
  templateSubjectId?: number | null;
  selectedTemplateAssistantIds?: Set<number>;
  onApplyTemplate?: (subject: Subject | null) => void;
  onToggleTemplateAssistant?: (assistantId: number) => void;
  templateCopyOptions?: Required<SubjectTemplateCopyOptions>;
  templatePreview?: SubjectTemplatePreview | null;
  templatePreviewLoading?: boolean;
  templatePreviewError?: boolean;
  onRetryTemplatePreview?: () => void;
  onTemplateCopyOptionChange?: (key: keyof SubjectTemplateCopyOptions, value: boolean) => void;
}
