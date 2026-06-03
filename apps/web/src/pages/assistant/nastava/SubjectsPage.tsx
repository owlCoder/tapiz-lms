import { useState } from "react";
import { Book, Info, Plus, X } from "../../../shared/components/icons";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Button } from "../../../shared/components/ui/forms/Button";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SkeletonSubjectCard } from "../../../shared/components/ui/skeleton/CardSkeletons";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/page-skeletons";
import {
  SubjectDetailPanel,
  SubjectForm,
  SubjectListPanel,
  useSubjectsPageController,
} from "../../../features/subjects";
import { usePlan, UpgradePlanDialog } from "../../../features/plan";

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
  const atSubjectLimit = isStarter && controller.subjects.length >= FREE_PLAN_SUBJECT_LIMIT;

  return (
    <Layout wide>
      {showUpgradeDialog && <UpgradePlanDialog onClose={() => setShowUpgradeDialog(false)} />}

      {controller.confirmDeactivate && (
        <ConfirmDialog
          icon={<X className="text-red-800" size={20} />}
          title={t("confirm.archiveTitle")}
          danger
          description={t("confirm.archiveDesc", { name: controller.confirmDeactivate.name })}
          confirmLabel={t("confirm.activating")}
          loading={controller.deactivateSubject.isPending}
          onConfirm={controller.handleDeactivate}
          onCancel={() => controller.setConfirmDeactivate(null)}
        />
      )}

      {controller.confirmActivate && (
        <ConfirmDialog
          icon={<Info className="text-primary-600" size={20} />}
          title={t("confirm.activateTitle")}
          description={t("confirm.activateDesc", { name: controller.confirmActivate.name })}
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
              icon={<Book size={18} className="mt-1 shrink-0 text-primary-600" />}
              action={
                atSubjectLimit
                  ? <Button variant="ghost" onClick={() => setShowUpgradeDialog(true)} icon={<Plus size={14} />}>{t("page.newSubject")}</Button>
                  : <Button variant="primary" onClick={form.startCreate} icon={<Plus size={14} />}>{t("page.newSubject")}</Button>
              }
            />

            <InfoBanner text={t("page.info")} />

            {(form.showCreateForm || form.editingSubject) && (
              <div className="max-w-full overflow-x-auto">
                <SubjectForm
                  mode={form.editingSubject ? "edit" : "create"}
                  name={form.formName}
                  code={form.formCode}
                  academicYear={form.formAcademicYear}
                  absenceThreshold={form.formThreshold}
                  sessionTypeLimits={form.formSessionTypeLimits}
                  smer={form.editingSubject ? (form.editingSubject.smer ?? "") : form.formSmer}
                  loading={form.formLoading}
                  onNameChange={form.setFormName}
                  onCodeChange={form.setFormCode}
                  onAcademicYearChange={form.setFormAcademicYear}
                  onThresholdChange={form.setFormThreshold}
                  onLimitsChange={form.setFormSessionTypeLimits}
                  onSmerChange={form.setFormSmer}
                  onSubmit={form.editingSubject
                    ? () => form.handleUpdate(
                      controller.selectedSubject?.id,
                      controller.handleSubjectUpdated,
                      (message) => controller.showToast(message, false),
                    )
                    : () => form.handleCreate(
                      controller.handleSubjectCreated,
                      (message) => controller.showToast(message, false),
                    )}
                  onCancel={form.cancelForm}
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
              <div className="overflow-x-auto">
                <SubjectListPanel
                  subjects={controller.subjects}
                  inactiveSubjects={controller.inactiveSubjects}
                  tab={controller.subjectTab}
                  selectedSubjectId={controller.selectedSubject?.id ?? null}
                  onTabChange={controller.handleSubjectTabChange}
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
    </Layout>
  );
}
