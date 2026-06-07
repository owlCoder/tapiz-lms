// Right-side panel in SubjectsPage: shows student enrollment or inactive subject state.
import { useNamespace } from "../../../i18n/useNamespace";
import { Users, UserCheck } from "@tapizlabs/ui";
import { EnrollmentPanel } from "./EnrollmentPanel";
import { AssistantPanel } from "./AssistantPanel";
import { EmptyState } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { CheckCircle, Info } from "@tapizlabs/ui";
import type { Subject } from "../../../shared/models/Subject";
import type { Student } from "../../../shared/models/Student";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import type { AvailableFilters, PanelTab, SubjectTab } from "../types";

interface SubjectDetailPanelProps {
  selectedSubject: Subject | null;
  subjectTab: SubjectTab;
  panelTab: PanelTab;
  onPanelTabChange: (tab: PanelTab) => void;

  // enrollment data
  availableStudents: Student[];
  availableTotalCount: number;
  availablePage: number;
  availableTotalPages: number;
  loadingAvailable: boolean;
  availableFilters: AvailableFilters;
  enrolledStudents: StudentSubject[];
  enrollLoading: number | null;
  loadingEnrolled: boolean;
  enrolledPage: number;
  batchEnrollLoading: boolean;
  batchUnenrollLoading: boolean;

  onAvailableFilterChange: (key: string, value: unknown) => void;
  onAvailablePageChange: (page: number) => void;
  onEnroll: (studentId: number) => void;
  onEnrollBulk: (studentIds: number[]) => Promise<void>;
  onEnrolledPageChange: (page: number) => void;
  onUnenroll: (studentId: number) => void;
  onBatchUnenroll: (studentIds: number[]) => Promise<void>;
  onActivate: (subject: Subject) => void;
  onShowToast: (msg: string, ok: boolean) => void;
}

// Layout placeholder to keep tab-bar height stable when no subject is selected.
function GhostTabs() {
  return (
    <div className="flex gap-1 bg-gray-100 pb-1 rounded-xl w-full sm:w-fit opacity-0 overflow-x-auto">
      <button className="opacity-0 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium">&nbsp;</button>
    </div>
  );
}

export function SubjectDetailPanel({
  selectedSubject,
  subjectTab,
  panelTab,
  onPanelTabChange,
  availableStudents,
  availableTotalCount,
  availablePage,
  availableTotalPages,
  loadingAvailable,
  availableFilters,
  enrolledStudents,
  enrollLoading,
  loadingEnrolled,
  enrolledPage,
  batchEnrollLoading,
  batchUnenrollLoading,
  onAvailableFilterChange,
  onAvailablePageChange,
  onEnroll,
  onEnrollBulk,
  onEnrolledPageChange,
  onUnenroll,
  onBatchUnenroll,
  onActivate,
  onShowToast,
}: SubjectDetailPanelProps) {
  const { t: tr } = useNamespace("subjects");
  if (subjectTab === "neaktivni") {
    if (!selectedSubject) {
      return (
        <div className="hidden md:block self-start">
          <EmptyState icon={<Info size={28} className="text-gray-700" />} message={tr("detailPanel.selectInactive")} />
        </div>
      );
    }
    return (
      <div>
        <GhostTabs />
        <div className="card flex flex-col items-center justify-center py-8 sm:py-12 text-center gap-3 p-4 sm:p-6">
          <span className="text-gray-400 text-xs sm:text-sm wrap-break-word">
            {tr("detailPanel.inactiveMsgBefore")} <strong>{selectedSubject.name}</strong> {tr("detailPanel.inactiveMsgAfter")}
          </span>
          <Button variant="primary" onClick={() => onActivate(selectedSubject)} className="w-full sm:w-auto">
            <CheckCircle /> {tr("detailPanel.activateBtn")}
          </Button>
        </div>
      </div>
    );
  }

  if (!selectedSubject) {
    return (
      <div className="hidden md:block self-start">
        <EmptyState icon={<Info size={28} className="text-gray-700" />} message={tr("detailPanel.selectSubject")} />
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Tab switcher */}
      <div className="flex gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-ink-100)] p-1 w-full sm:w-fit">
        {(["studenti", "asistenti"] as PanelTab[]).map((t) => (
          <button
            key={t}
            onClick={() => onPanelTabChange(t)}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium capitalize transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
              panelTab === t ? "bg-[var(--color-ink-200)] text-[var(--color-txt-1)] shadow-sm" : "text-[var(--color-txt-3)] hover:text-[var(--color-txt-2)]"
            }`}
          >
            {t === "studenti" ? <Users size={14} /> : <UserCheck size={14} />}
            {t === "studenti" ? tr("detailPanel.tabStudents") : tr("detailPanel.tabAssistants")}
          </button>
        ))}
      </div>

      {panelTab === "studenti" ? (
        <div className="overflow-x-auto -mx-2 sm:mx-0 px-2 sm:px-0">
          <EnrollmentPanel
            availableStudents={availableStudents}
            availableTotalCount={availableTotalCount}
            availablePage={availablePage}
            availableTotalPages={availableTotalPages}
            loadingAvailable={loadingAvailable}
            availableFilters={availableFilters}
            onAvailableFilterChange={onAvailableFilterChange}
            onAvailablePageChange={onAvailablePageChange}
            onEnroll={onEnroll}
            onEnrollBulk={onEnrollBulk}
            batchEnrollLoading={batchEnrollLoading}
            enrolledStudents={enrolledStudents}
            enrollLoading={enrollLoading}
            loadingEnrolled={loadingEnrolled}
            enrolledPage={enrolledPage}
            onEnrolledPageChange={onEnrolledPageChange}
            onUnenroll={onUnenroll}
            batchUnenrollLoading={batchUnenrollLoading}
            onBatchUnenroll={onBatchUnenroll}
          />
        </div>
      ) : (
        <AssistantPanel
          subjectId={selectedSubject.id}
          subjectName={selectedSubject.name}
          isOwner={true}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
}


