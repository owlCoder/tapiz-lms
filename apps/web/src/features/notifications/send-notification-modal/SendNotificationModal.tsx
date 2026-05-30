import { createPortal } from "react-dom";
import { useNamespace } from "../../../i18n/useNamespace";
import { MessageField } from "./MessageField";
import { RecipientModeSelector } from "./RecipientModeSelector";
import { SendNotificationFooter } from "./SendNotificationFooter";
import { SendNotificationHeader } from "./SendNotificationHeader";
import { SendNotificationSuccess } from "./SendNotificationSuccess";
import { StudentPicker } from "./StudentPicker";
import { SubjectSelector } from "./SubjectSelector";
import type { SendNotificationModalProps } from "./types";
import { useSendNotificationModalManager } from "./useSendNotificationModalManager";

export function SendNotificationModal({
  subjectId: initialSubjectId,
  subjectName: initialSubjectName,
  onClose,
}: SendNotificationModalProps) {
  const { t } = useNamespace("notifications");
  const manager = useSendNotificationModalManager({
    initialSubjectId,
    initialSubjectName,
  });

  return createPortal(
    <div
      className="fixed inset-0 z-300 flex items-center justify-center bg-[rgba(5,6,8,0.55)] px-4 backdrop-blur-[8px]"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[calc(100vh-64px)] w-full max-w-lg flex-col border border-[var(--color-border-hi)] border-t-2 border-t-[var(--color-primary-300)] bg-[var(--color-ink-200)] [animation:var(--animate-scale-in)]"
        onClick={(event) => event.stopPropagation()}
      >
        <SendNotificationHeader
          resolvedSubjectName={manager.resolvedSubjectName}
          resolvedAcademicYear={manager.resolvedAcademicYear}
          onClose={onClose}
        />

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {manager.sent !== null ? (
            <SendNotificationSuccess sent={manager.sent} />
          ) : (
            <>
              {!initialSubjectId && (
                <SubjectSelector
                  subjects={manager.activeSubjects}
                  selectedSubjectId={manager.subjectId}
                  onSelect={manager.setSubject}
                />
              )}

              {manager.subjectId && (
                <RecipientModeSelector
                  mode={manager.mode}
                  onChange={manager.setMode}
                />
              )}

              {manager.subjectId && manager.mode === "single" && (
                <StudentPicker
                  search={manager.search}
                  onSearchChange={manager.setSearch}
                  students={manager.filteredStudents}
                  selectedStudentId={manager.selectedStudentId}
                  studentsLoading={manager.studentsLoading}
                  onSelectStudent={manager.setSelectedStudentId}
                />
              )}

              <MessageField message={manager.message} onChange={manager.setMessage} />

              {manager.sendError && (
                <p className="text-xs text-[var(--color-warn)]">{t("modal.sendError")}</p>
              )}
            </>
          )}
        </div>

        <SendNotificationFooter
          sent={manager.sent}
          canSend={manager.canSend}
          sendPending={manager.sendPending}
          onClose={onClose}
          onSend={manager.send}
        />
      </div>
    </div>,
    document.body,
  );
}

