import { BaseModal, Bell, Button, FormError, X } from "@stative/ui";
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
      size={manager.sent !== null ? "md" : "2xl"}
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
            {manager.recipients ? (
              <p className="mr-auto min-w-0 truncate text-xs font-semibold text-txt-3 max-sm:w-full">{t("modal.summary", { recipients: manager.recipients })}</p>
            ) : null}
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
      {manager.sent !== null ? (
        <SendNotificationSuccess sent={manager.sent} />
      ) : (
        // Who on the left, what on the right; one column on a phone.
        <div className="grid items-start gap-6 md:grid-cols-2">
          <section className="flex min-w-0 flex-col gap-4">
            <h4 className="text-sm font-semibold text-txt-1">{t("modal.toGroup")}</h4>
            {!initialSubjectId && (
              <SubjectSelector subjects={manager.activeSubjects} selectedSubjectId={manager.subjectId} onSelect={manager.setSubject} />
            )}
            {manager.subjectId && (
              <RecipientModeSelector mode={manager.mode} enrolled={manager.enrolled} onChange={manager.setMode} />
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
          </section>

          <section className="flex min-w-0 flex-col gap-4 md:border-l md:border-(--tapiz-card-border) md:pl-6">
            <h4 className="text-sm font-semibold text-txt-1">{t("modal.contentGroup")}</h4>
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
          </section>
        </div>
      )}
    </BaseModal>
  );
}
