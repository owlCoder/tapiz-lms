import { useState } from "react";
import { Book, Info, X, Plus } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader, Button } from "@tapizlabs/ui";
import { SkeletonSubjectCard } from "../../../shared/components/ui/skeleton/CardSkeletons";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import {
  SubjectDetailPanel,
  SubjectForm,
  SubjectListPanel,
  useSubjectsPageController,
} from "../../../features/subjects";
import type { SubjectTab } from "../../../features/subjects";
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
              <div className="col-span-full flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit dark:bg-gray-800">
                  {(["aktivni", "neaktivni"] as SubjectTab[]).map((t2) => (
                    <button key={t2} onClick={() => controller.handleSubjectTabChange(t2)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${controller.subjectTab === t2 ? "bg-[var(--color-ink-100)] text-[var(--color-txt-1)] shadow-sm" : "text-[var(--color-txt-3)] hover:text-[var(--color-txt-2)]"}`}>
                      <span className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${t2 === "aktivni" ? "bg-green-400" : "bg-gray-400"}`} />
                        {t2 === "aktivni" ? controller.t("tabs.active") : controller.t("tabs.inactive")}
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${controller.subjectTab === t2 ? "bg-[color-mix(in_srgb,var(--color-primary-300)_16%,var(--color-ink-100))] text-[var(--color-primary-300)]" : "bg-[var(--color-ink-200)] text-[var(--color-txt-3)]"}`}>
                          {t2 === "aktivni" ? controller.subjects.length : controller.inactiveSubjects.length}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <Button variant="primary" icon={<Plus size={14} />} onClick={atSubjectLimit ? () => setShowUpgradeDialog(true) : form.startCreate}>
                  {controller.t("page.newSubject")}
                </Button>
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
    </Layout>
  );
}


