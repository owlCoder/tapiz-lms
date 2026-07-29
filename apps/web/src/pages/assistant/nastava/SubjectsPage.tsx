import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Book, Info, WarningTriangle, Plus } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SkeletonSubjectCard } from "../../../shared/components/ui/skeleton/CardSkeletons";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import {
  SubjectDetailPanel,
  SubjectForm,
  SubjectListPanel,
  useSubjectsPageController,
} from "../../../features/subjects";
import { facultyManagerService, type StudyProgram } from "../../../features/facultyManager";
import { usePlan, UpgradePlanDialog } from "../../../features/plan";
import { SegmentedTabs } from "../../../shared/components/ui/segmentedTabs";

function SubjectsPageLoading() {
  return (
    <>
      <SkeletonPageHeader />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
        <div className="space-y-3 sm:space-y-4">
          {[0, 1, 2].map((index) => <SkeletonSubjectCard key={index} />)}
        </div>
        <div className="card">
          <div className="flex h-full items-center justify-center py-12" />
        </div>
      </div>
    </>
  );
}

const FREE_PLAN_SUBJECT_LIMIT = 2;

export default function SubjectsPage() {
  const controller = useSubjectsPageController();
  const { form, t } = controller;
  const { isStarter } = usePlan();
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const { data: studyPrograms = [] } = useQuery<StudyProgram[]>({
    queryKey: ["facultyManager", "studyPrograms"],
    staleTime: 5 * 60 * 1000,
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });
  const atSubjectLimit = isStarter && controller.subjects.length >= FREE_PLAN_SUBJECT_LIMIT;

  return (
    <>
      {showUpgradeDialog && <UpgradePlanDialog onClose={() => setShowUpgradeDialog(false)} />}

      {controller.confirmDeactivate && (
        <ConfirmDialog
          icon={<WarningTriangle size={20} />}
          title={t("confirm.archiveTitle")}
          danger
          description={
            <>
              {t("confirm.archiveDescBefore")} <strong className="text-primary-300">{controller.confirmDeactivate.name}</strong> {t("confirm.archiveDescAfter")}
            </>
          }
          confirmLabel={t("confirm.archiving")}
          loading={controller.deactivateSubject.isPending}
          onConfirm={controller.handleDeactivate}
          onCancel={() => controller.setConfirmDeactivate(null)}
        />
      )}

      {controller.confirmActivate && (
        <ConfirmDialog
          icon={<Info className="text-primary-300" size={20} />}
          title={t("confirm.activateTitle")}
          description={
            <>
              {t("confirm.activateDescBefore")} <strong className="text-primary-300">{controller.confirmActivate.name}</strong> {t("confirm.activateDescAfter")}
            </>
          }
          confirmLabel={t("confirm.activating")}
          loading={controller.activateSubject.isPending}
          onConfirm={controller.handleActivate}
          onCancel={() => controller.setConfirmActivate(null)}
        />
      )}

      <div className="space-y-4 px-2 sm:space-y-5 sm:px-0" style={{ animation: "var(--animate-fade-in-up)" }}>
        {controller.isLoading ? (
          <SubjectsPageLoading />
        ) : (
          <>
            <PageHeader
              title={t("page.title")}
              subtitle={t("page.subtitle", { count: controller.subjects.length })}
              icon={<Book size={18} />}
              action={(
                <Button variant="primary" icon={<Plus size={14} />} onClick={atSubjectLimit ? () => setShowUpgradeDialog(true) : form.startCreate}>
                  {controller.t("page.newSubject")}
                </Button>
              )}
              aside={<InfoBanner text={t("page.info")} />}
            />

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
                  copyMaterials={form.copyMaterials}
                  onCopyMaterialsChange={form.setCopyMaterials}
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

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
              <div className="col-span-full flex flex-wrap items-center gap-2">
                <SegmentedTabs
                  activeId={controller.subjectTab}
                  onChange={controller.handleSubjectTabChange}
                  buttonClassName="min-w-[152px] justify-between capitalize"
                  items={[
                    {
                      id: "aktivni",
                      label: (
                        <>
                          <span className="h-2.5 w-2.5 rounded-xs bg-good" />
                          {controller.t("tabs.active")}
                        </>
                      ),
                      badge: controller.subjects.length,
                    },
                    {
                      id: "neaktivni",
                      label: (
                        <>
                          <span className="h-2.5 w-2.5 rounded-xs bg-txt-4" />
                          {controller.t("tabs.inactive")}
                        </>
                      ),
                      badge: controller.inactiveSubjects.length,
                    },
                  ]}
                />
              </div>

              <div>
                <SubjectListPanel
                  subjects={controller.subjects}
                  inactiveSubjects={controller.inactiveSubjects}
                  tab={controller.subjectTab}
                  selectedSubjectId={controller.selectedSubject?.id ?? null}
                  onSelect={controller.handleSubjectSelect}
                  onEdit={form.startEdit}
                  onDeactivate={controller.setConfirmDeactivate}
                  onActivate={controller.setConfirmActivate}
                  onToggleSelfEnrollment={controller.handleToggleSelfEnrollment}
                  onHover={controller.handleHover}
                  onReorder={controller.handleReorder}
                  isFreePlan={isStarter}
                  onUpgrade={() => setShowUpgradeDialog(true)}
                />
              </div>

              <SubjectDetailPanel
                selectedSubject={controller.selectedSubject}
                subjectTab={controller.subjectTab}
                panelTab={controller.panelTab}
                onPanelTabChange={controller.setPanelTab}
                availableStudents={controller.availableStudents}
                availableTotalCount={controller.availableTotalCount}
                availablePage={controller.availablePage}
                availableTotalPages={controller.availableTotalPages}
                loadingAvailable={controller.loadingAvailable}
                availableFilters={controller.availableFilters}
                enrolledStudents={controller.enrolledStudents}
                enrollLoading={controller.enrollLoading}
                loadingEnrolled={controller.loadingEnrolled}
                enrolledPage={controller.enrolledPage}
                batchEnrollLoading={controller.batchEnrollLoading}
                batchUnenrollLoading={controller.batchUnenrollLoading}
                onAvailableFilterChange={controller.handleAvailableFilterChange}
                onAvailablePageChange={controller.setAvailablePage}
                onEnroll={controller.handleEnroll}
                onEnrollBulk={controller.handleEnrollBulk}
                onEnrolledPageChange={controller.setEnrolledPage}
                onUnenroll={controller.handleUnenroll}
                onBatchUnenroll={controller.handleBatchUnenroll}
                onActivate={controller.setConfirmActivate}
                onShowToast={controller.showToast}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}
