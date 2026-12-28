import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, CheckCircle, ConfirmDialog, Package, Plus } from "@stative/ui";
import {
  LinkYearsDialog,
  NewYearDialog,
  SubjectDetailPanel,
  SubjectForm,
  SubjectListPanel,
  TransferReviewDialog,
  useInitialSubject,
  useSubjectsPageController,
} from "../../../features/subjects";
import { facultyManagerService, type StudyProgram } from "../../../features/facultyManager";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { setActiveSubjectId } from "../../../shared/subject-switcher/store";
import { groupCourses, latestYears, sortCourses } from "../../../shared/models/courses";
import type { Subject } from "../../../shared/models/Subject";

export default function SubjectsPage() {
  const controller = useSubjectsPageController();
  const { form, t } = controller;
  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    staleTime: 5 * 60 * 1000,
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });

  const all = [...controller.subjects, ...controller.inactiveSubjects];
  // One entry per course, in the order set by dragging; archived when none of its years is in use.
  const courses = sortCourses(groupCourses(all));
  const active = courses.filter((course) => course.latest.isActive);
  const archived = courses.filter((course) => !course.latest.isActive);
  const visible = [...active, ...archived].flatMap((course) => [course.latest, ...course.years.filter((year) => year !== course.latest)]);
  // Read the chosen subject from the list, so a removed one never stays open.
  const selected = all.find((subject) => subject.id === controller.selectedSubject?.id) ?? null;
  const selectedCourse = courses.find((course) => course.years.some((year) => year.id === selected?.id));
  const [newYearOf, setNewYearOf] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [linkOf, setLinkOf] = useState<string | null>(null);
  const linkCourse = courses.find((course) => course.key === linkOf);
  const editing = form.editingSubject;
  const editingYears = editing ? courses.find((course) => course.years.some((year) => year.id === editing.id))?.years ?? [] : [];
  const newYearCourse = courses.find((course) => course.key === newYearOf);
  const reviewed = all.find((subject) => subject.id === reviewId);
  const earlier = reviewed
    ? courses.find((course) => course.years.some((year) => year.id === reviewed.id))?.years.filter((year) => year.academicYear < reviewed.academicYear) ?? []
    : [];
  const open = (subject: Subject) => {
    // Other pages follow the subject chosen here.
    setActiveSubjectId(subject.id);
    controller.selectSubject(subject);
  };
  useInitialSubject({
    subjects: all,
    visible,
    selectedId: controller.selectedSubject?.id ?? null,
    onSelect: controller.selectSubject,
    onLinked: controller.selectSubject,
  });

  if (controller.isLoading) return <PageLoadingState />;

  return (
    <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      <ScreenTitle title={t("page.title")} subtitle={t("page.subtitle", { count: active.length })}>
        <Button variant="primary" icon={<Plus size={16} />} onClick={form.startCreate}>{t("page.newSubject")}</Button>
      </ScreenTitle>

      {/* Phones show the list or the chosen subject, never both. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className={selected ? "hidden lg:block" : ""}>
          <SubjectListPanel
            subjects={active.map((course) => course.latest)}
            inactiveSubjects={archived.map((course) => course.latest)}
            yearCounts={new Map(courses.map((course) => [course.latest.id, course.years.length]))}
            selectedSubjectId={selectedCourse?.latest.id ?? null}
            onSelect={open}
            onHover={controller.handleHover}
            onCreate={form.startCreate}
            onReorder={(ids) => void controller.handleReorder(ids.flatMap((id) => (
              active.find((course) => course.latest.id === id)?.years.filter((year) => year.isActive).map((year) => year.id) ?? []
            )))}
          />
        </div>
        {selected && (
          <SubjectDetailPanel
            key={selected.id}
            subject={selected}
            years={selectedCourse?.years ?? [selected]}
            onSelectYear={(id) => { const year = all.find((item) => item.id === id); if (year) open(year); }}
            onNewYear={() => setNewYearOf(selectedCourse?.key ?? null)}
            onReview={() => setReviewId(selected.id)}
            onLink={() => setLinkOf(selectedCourse?.key ?? null)}
            onBack={controller.clearSelection}
            onEdit={() => form.startEdit(selected)}
            onArchive={() => controller.setConfirmDeactivate(selected)}
            onActivate={() => controller.setConfirmActivate(selected)}
            onToggleSelfEnrollment={(enabled) => void controller.handleToggleSelfEnrollment(selected, enabled)}
            enrolled={{
              students: controller.enrolledStudents,
              loading: controller.loadingEnrolled,
              page: controller.enrolledPage,
              onPageChange: controller.setEnrolledPage,
              busyId: controller.enrollLoading,
              onUnenroll: controller.handleUnenroll,
              removingAll: controller.batchUnenrollLoading,
              onBatchUnenroll: controller.handleBatchUnenroll,
            }}
            available={{
              students: controller.availableStudents,
              total: controller.availableTotalCount,
              page: controller.availablePage,
              totalPages: controller.availableTotalPages,
              loading: controller.loadingAvailable,
              filters: controller.availableFilters,
              onFilterChange: controller.handleAvailableFilterChange,
              onPageChange: controller.setAvailablePage,
              enrolling: controller.batchEnrollLoading,
              onEnroll: controller.handleEnrollBulk,
            }}
            onShowToast={controller.showToast}
          />
        )}
      </div>

      <SubjectForm
            isOpen={form.showCreateForm || form.editingSubject !== null}
            mode={form.editingSubject ? "edit" : "create"}
            name={form.formName}
            code={form.formCode}
            academicYear={form.formAcademicYear}
            absenceThreshold={form.formThreshold}
            sessionTypeLimits={form.formSessionTypeLimits}
            weeklyHours={form.formWeeklyHours}
            studyProgramId={form.formStudyProgramId}
            studyPrograms={studyPrograms}
            minAttendancePct={form.formMinAttendancePct}
            qrRotateIntervalSec={form.formQrRotateIntervalSec}
            smer={form.editingSubject ? (form.editingSubject.smer ?? "") : form.formSmer}
            yearCount={editingYears.length}
            originalCode={editing?.code}
            codeForAllYears={form.codeForAllYears}
            onCodeForAllYears={form.setCodeForAllYears}
            loading={form.formLoading}
            onNameChange={form.setFormName}
            onCodeChange={form.setFormCode}
            onAcademicYearChange={form.setFormAcademicYear}
            onThresholdChange={form.setFormThreshold}
            onLimitsChange={form.setFormSessionTypeLimits}
            onWeeklyHoursChange={form.setFormWeeklyHours}
            onStudyProgramIdChange={form.setFormStudyProgramId}
            onMinAttendancePctChange={form.setFormMinAttendancePct}
            onQrRotateIntervalSecChange={form.setFormQrRotateIntervalSec}
            onSmerChange={form.setFormSmer}
            templateSubjects={latestYears(controller.subjects)}
            templateSubjectId={form.templateSubjectId}
            selectedTemplateAssistantIds={form.selectedTemplateAssistantIds}
            onApplyTemplate={form.applyTemplate}
            onToggleTemplateAssistant={form.toggleTemplateAssistant}
            templateCopyOptions={form.templateCopyOptions}
            templatePreview={form.templatePreview}
            templatePreviewLoading={form.templatePreviewLoading}
            templatePreviewError={form.templatePreviewError}
            onRetryTemplatePreview={form.retryTemplatePreview}
            onTemplateCopyOptionChange={form.setTemplateCopyOption}
            onSubmit={form.editingSubject
              ? () => form.handleUpdate(
                controller.selectedSubject?.id,
                controller.handleSubjectUpdated,
                (message) => controller.showToast(message, false),
                editingYears.filter((year) => year.id !== editing?.id).map((year) => year.id),
              )
              : () => form.handleCreate(
                controller.handleSubjectCreated,
                (message) => controller.showToast(message, false),
                (message) => controller.showToast(message, false),
              )}
            onCancel={form.cancelForm}
          />

      {newYearCourse && (
        <NewYearDialog
          course={newYearCourse}
          onClose={() => setNewYearOf(null)}
          onCreated={(subject, review) => {
            setNewYearOf(null);
            setActiveSubjectId(subject.id);
            controller.handleYearCreated(subject);
            if (review) setReviewId(subject.id);
          }}
        />
      )}

      {linkCourse && (
        <LinkYearsDialog
          course={linkCourse}
          courses={courses}
          onClose={() => setLinkOf(null)}
          onLinked={() => {
            setLinkOf(null);
            controller.showToast(t("link.done"), true);
          }}
        />
      )}

      {reviewed && earlier.length > 0 && (
        <TransferReviewDialog subject={reviewed} earlier={earlier} onClose={() => setReviewId(null)} />
      )}

      {controller.confirmDeactivate && (
        <ConfirmDialog
          icon={<Package size={18} />}
          confirmIcon={<Package size={15} />}
          title={t("confirm.archiveTitle")}
          description={t("confirm.archiveDesc", { name: `${controller.confirmDeactivate.name} (${controller.confirmDeactivate.academicYear})` })}
          confirmLabel={t("confirm.archive")}
          loading={controller.deactivateSubject.isPending}
          onConfirm={controller.handleDeactivate}
          onCancel={() => controller.setConfirmDeactivate(null)}
        />
      )}

      {controller.confirmActivate && (
        <ConfirmDialog
          icon={<CheckCircle size={18} />}
          confirmIcon={<CheckCircle size={15} />}
          title={t("confirm.activateTitle")}
          description={t("confirm.activateDesc", { name: controller.confirmActivate.name })}
          confirmLabel={t("confirm.activate")}
          loading={controller.activateSubject.isPending}
          onConfirm={controller.handleActivate}
          onCancel={() => controller.setConfirmActivate(null)}
        />
      )}
    </div>
  );
}
