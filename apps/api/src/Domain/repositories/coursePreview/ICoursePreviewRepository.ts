export interface CoursePreviewStudentRow {
  id: number;
  label: string;
  group: number | null;
  direction: string;
  directionLabel: string;
  teamId: number | null;
}

export interface CoursePreviewContent {
  subject: { id: number; name: string; code: string; academicYear: string } | null;
  materials: Array<{
    id: number;
    title: string;
    isPublished: boolean;
    publishAt: Date | null;
    expiresAt: Date | null;
  }>;
  quizzes: Array<{
    id: number;
    title: string;
    opensAt: Date | null;
    closesAt: Date | null;
    durationMinutes: number | null;
  }>;
  quizTeamWindows: Array<{
    quizId: number;
    teamId: number;
    opensAt: Date | null;
    closesAt: Date | null;
  }>;
  activities: Array<{
    id: number;
    title: string;
    visibleFrom: Date | null;
    uploadsOpenAt: Date | null;
    uploadsCloseAt: Date | null;
  }>;
  syllabus: Array<{
    id: number;
    title: string;
    weekNumber: number;
    materialIds: number[];
  }>;
}

export interface ICoursePreviewRepository {
  listStudents(subjectId: number): Promise<CoursePreviewStudentRow[]>;
  loadContent(subjectId: number): Promise<CoursePreviewContent>;
}
