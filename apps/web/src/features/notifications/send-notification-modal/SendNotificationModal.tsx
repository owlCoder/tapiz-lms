import { BaseModal, Bell, Button, FormError, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { MessageField } from "./MessageField";
import { NotificationTargetFields } from "./NotificationTargetFields";
import { RecipientModeSelector } from "./RecipientModeSelector";
import { SendNotificationSuccess } from "./SendNotificationSuccess";
import { StudentPicker } from "./StudentPicker";
import { SubjectSelector } from "./SubjectSelector";
import type { SendNotificationModalProps } from "./types";
import { useSendNotificationModalManager } from "./useSendNotificationModalManager";

export function SendNotificationModal({
  isOpen = true,
  subjectId: initialSubjectId,
  subjectName: initialSubjectName,
  onClose,
}: SendNotificationModalProps) {
  const { t } = useNamespace("notifications");
  const manager = useSendNotificationModalManager({
    initialSubjectId,
    initialSubjectName,
  });

  const subtitle = manager.resolvedSubjectName
    ? `${manager.resolvedSubjectName}${manager.resolvedAcademicYear ? ` · ${manager.resolvedAcademicYear}` : ""}`
    : undefined;

  return (
    <BaseModal
      size="lg"
      isOpen={isOpen}
      onClose={onClose}
      title={t("modal.title")}
      subtitle={subtitle}
      icon={<Bell size={18} />}
      closeLabel={t("modal.cancel")}
      footer={
        manager.sent !== null ? (
          <Button variant="primary" icon={<X size={14} />} onClick={onClose}>
            {t("modal.close")}
          </Button>
        ) : (
          <>
            <Button variant="secondary" icon={<X size={14} />} onClick={onClose} disabled={manager.sendPending}>
              {t("modal.cancel")}
            </Button>
            <Button icon={<Bell size={14} />} disabled={!manager.canSend} loading={manager.sendPending} onClick={manager.send}>
              {t("modal.send")}
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-5">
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

            {manager.subjectId && (
              <NotificationTargetFields
                subjectId={manager.subjectId}
                category={manager.category}
                targetId={manager.targetId}
                onCategoryChange={manager.setCategory}
                onTargetIdChange={manager.setTargetId}
              />
            )}

            <MessageField message={manager.message} onChange={manager.setMessage} />

            <FormError message={manager.sendError ? t("modal.sendError") : null} />
          </>
        )}
      </div>
    </BaseModal>
  );
}
