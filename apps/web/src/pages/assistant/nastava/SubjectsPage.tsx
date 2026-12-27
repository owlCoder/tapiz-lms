import { useQuery } from "@tanstack/react-query";
import { Button, CheckCircle, ConfirmDialog, Package, Plus } from "@tapizlabs/ui";
import {
  SubjectDetailPanel,
  SubjectForm,
  SubjectListPanel,
  useInitialSubject,
  useSubjectsPageController,
} from "../../../features/subjects";
import { facultyManagerService, type StudyProgram } from "../../../features/facultyManager";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { setActiveSubjectId } from "../../../shared/subject-switcher/store";

export default function SubjectsPage() {
  const controller = useSubjectsPageController();
  const { form, t } = controller;
  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    staleTime: 5 * 60 * 1000,
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });

  const visible = [...controller.subjects, ...controller.inactiveSubjects];
  // Read the chosen subject from the list, so a removed one never stays open.
  const selected = visible.find((subject) => subject.id === controller.selectedSubject?.id) ?? null;
  useInitialSubject({
    subjects: controller.subjects,
    visible,
    selectedId: controller.selectedSubject?.id ?? null,
    onSelect: controller.selectSubject,
    onLinked: controller.selectSubject,
  });

  if (controller.isLoading) return <PageLoadingState />;

  return (
    <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      <ScreenTitle title={t("page.title")} subtitle={t("page.subtitle", { count: controller.subjects.length })}>
        <Button variant="primary" icon={<Plus size={16} />} onClick={form.startCreate}>{t("page.newSubject")}</Button>
      </ScreenTitle>

      {/* Phones show the list or the chosen subject, never both. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className={selected ? "hidden lg:block" : ""}>
          <SubjectListPanel
            subjects={controller.subjects}
            inactiveSubjects={controller.inactiveSubjects}
            selectedSubjectId={selected?.id ?? null}
            onSelect={(subject) => {
              // Other pages follow the subject chosen here.
              setActiveSubjectId(subject.id);
              controller.selectSubject(subject);
            }}
            onHover={controller.handleHover}
            onCreate={form.startCreate}
            onReorder={controller.handleReorder}
          />
        </div>
        {selected && (
          <SubjectDetailPanel
            key={selected.id}
            subject={selected}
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
            templateSubjects={controller.subjects}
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
              )
              : () => form.handleCreate(
                controller.handleSubjectCreated,
                (message) => controller.showToast(message, false),
                (message) => controller.showToast(message, false),
              )}
            onCancel={form.cancelForm}
          />

      {controller.confirmDeactivate && (
        <ConfirmDialog
          icon={<Package size={18} />}
          confirmIcon={<Package size={15} />}
          title={t("confirm.archiveTitle")}
          description={t("confirm.archiveDesc", { name: controller.confirmDeactivate.name })}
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
