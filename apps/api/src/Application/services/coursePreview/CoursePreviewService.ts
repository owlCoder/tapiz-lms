import type {
  CoursePreviewItemDto,
  CoursePreviewItemStatus,
  CoursePreviewRequestDto,
  CoursePreviewResultDto,
  CoursePreviewTargetDto,
  CoursePreviewViewerOptionsDto,
} from "../../../Domain/dto/coursePreview/CoursePreviewDto";
import type { ICoursePreviewRepository, CoursePreviewStudentRow } from "../../../Domain/repositories/coursePreview/ICoursePreviewRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ICoursePreviewService } from "../../../Domain/services/coursePreview/ICoursePreviewService";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { activityState, publicationState, quizWindowState } from "./coursePreviewRules";

export class CoursePreviewService implements ICoursePreviewService {
  constructor(
    private readonly repo: ICoursePreviewRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  private async authorize(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return access.value ? Ok(undefined) : ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
  }

  async listViewers(assistantId: number, subjectId: number): Promise<Result<CoursePreviewViewerOptionsDto>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return access;
    const students = await this.repo.listStudents(subjectId);
    const directions = new Map<string, string>();
    for (const student of students) {
      const current = directions.get(student.direction);
      if (!current || (current === student.direction && student.directionLabel !== student.direction)) {
        directions.set(student.direction, student.directionLabel);
      }
    }
    return Ok({
      students: students.map(({ id, label, group, direction }) => ({ id, label, group, direction })),
      groups: [...new Set(students.flatMap((student) => student.group == null ? [] : [student.group]))].sort((a, b) => a - b),
      directions: [...directions].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
    });
  }

  async preview(assistantId: number, subjectId: number, request: CoursePreviewRequestDto): Promise<Result<CoursePreviewResultDto>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return access;

    const asOf = new Date(request.asOf);
    if (Number.isNaN(asOf.getTime())) return ErrCode(MessageCode.INVALID_REQUEST);

    const students = await this.repo.listStudents(subjectId);
    const selected = selectStudents(students, request);
    if (!selected) return ErrCode(MessageCode.INVALID_REQUEST);
    if (selected.students.length === 0) return ErrCode(MessageCode.STUDENT_NOT_FOUND);

    const content = await this.repo.loadContent(subjectId);
    if (!content.subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);

    const materialItems = content.materials.map((material): CoursePreviewItemDto => {
      const state = publicationState(material.isPublished, material.publishAt, material.expiresAt, asOf);
      return item("material", material.id, material.title, state, material.publishAt, material.expiresAt, selected.students.length);
    });
    const materialStatusById = new Map(materialItems.map((entry) => [entry.id, entry.status]));

    const quizWindowByTeam = new Map(content.quizTeamWindows.map((window) => [`${window.quizId}:${window.teamId}`, window]));
    const quizItems = content.quizzes.map((quiz): CoursePreviewItemDto => {
      const states = selected.students.map((student) => {
        const override = student.teamId == null ? undefined : quizWindowByTeam.get(`${quiz.id}:${student.teamId}`);
        return quizWindowState(override ? override.opensAt : quiz.opensAt, override ? override.closesAt : quiz.closesAt, asOf);
      });
      const first = states[0];
      const same = states.every((state) => state.status === first.status && state.reason === first.reason);
      const effectiveBounds = selected.students.length === 1 && selected.students[0].teamId != null
        ? quizWindowByTeam.get(`${quiz.id}:${selected.students[0].teamId}`)
        : undefined;
      return item(
        "quiz",
        quiz.id,
        quiz.title,
        same ? first : { status: "mixed", reason: "varies_by_student" },
        effectiveBounds ? effectiveBounds.opensAt : quiz.opensAt,
        effectiveBounds ? effectiveBounds.closesAt : quiz.closesAt,
        selected.students.length,
      );
    });

    const activityItems = content.activities.map((activity): CoursePreviewItemDto => {
      const state = activityState(activity.visibleFrom, activity.uploadsOpenAt, activity.uploadsCloseAt, asOf);
      return item("activity", activity.id, activity.title, state, activity.visibleFrom, activity.uploadsCloseAt, selected.students.length);
    });

    const syllabusItems = content.syllabus.map((week): CoursePreviewItemDto => {
      const linkedStatuses = week.materialIds.map((id) => materialStatusById.get(id)).filter((status): status is CoursePreviewItemStatus => status != null);
      const visibleCount = linkedStatuses.filter((status) => status === "visible").length;
      return {
        ...item("syllabus", week.id, week.title, { status: "visible", reason: "always_visible" }, null, null, selected.students.length),
        linkedVisibleCount: visibleCount,
        linkedHiddenCount: linkedStatuses.length - visibleCount,
      };
    });

    const items = [...syllabusItems, ...materialItems, ...quizItems, ...activityItems];
    return Ok({
      subject: content.subject,
      asOf: asOf.toISOString(),
      target: selected.target,
      summary: summarize(items),
      items,
    });
  }
}

function selectStudents(
  students: CoursePreviewStudentRow[],
  request: CoursePreviewRequestDto,
): { students: CoursePreviewStudentRow[]; target: CoursePreviewTargetDto } | null {
  if (request.target === "student" && request.studentId != null) {
    const selected = students.filter((student) => student.id === request.studentId);
    return { students: selected, target: { type: "student", label: selected[0]?.label ?? "", studentCount: selected.length } };
  }
  if (request.target === "group" && request.group != null) {
    const direction = request.direction?.trim();
    const selected = students.filter((student) => (
      student.group === request.group
      && (!direction || student.direction === direction)
    ));
    const directionLabel = direction ? selected[0]?.directionLabel ?? direction : null;
    const label = directionLabel ? `${request.group} · ${directionLabel}` : String(request.group);
    return { students: selected, target: { type: "group", label, studentCount: selected.length } };
  }
  if (request.target === "direction" && request.direction?.trim()) {
    const direction = request.direction.trim();
    const selected = students.filter((student) => student.direction === direction);
    return { students: selected, target: { type: "direction", label: selected[0]?.directionLabel ?? direction, studentCount: selected.length } };
  }
  return null;
}

function item(
  kind: CoursePreviewItemDto["kind"],
  id: number,
  title: string,
  state: { status: CoursePreviewItemStatus; reason: CoursePreviewItemDto["reason"] },
  from: Date | null,
  until: Date | null,
  affectedStudentCount: number,
): CoursePreviewItemDto {
  return {
    kind,
    id,
    title,
    status: state.status,
    reason: state.reason,
    availableFrom: from?.toISOString() ?? null,
    availableUntil: until?.toISOString() ?? null,
    affectedStudentCount,
    linkedVisibleCount: null,
    linkedHiddenCount: null,
  };
}

function summarize(items: CoursePreviewItemDto[]): CoursePreviewResultDto["summary"] {
  const summary = { visible: 0, locked: 0, scheduled: 0, expired: 0, hidden: 0, mixed: 0 };
  for (const entry of items) summary[entry.status] += 1;
  return summary;
}
