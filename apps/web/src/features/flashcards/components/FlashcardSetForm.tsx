import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, FormError, Input, Layers, Select, X } from "@tapizlabs/ui";
import { useEnrolledSubjects } from "../../subjects/hooks/useSubjectQueries";

interface FlashcardSetFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: { name: string; subjectId: number }) => void;
  isSubmitting: boolean;
  error?: string | null;
}

export function FlashcardSetForm({ isOpen, onClose, onSubmit, isSubmitting, error }: FlashcardSetFormProps) {
  const { t } = useTranslation("flashcards");
  const { data: subjects = [] } = useEnrolledSubjects();
  const [name, setName] = useState("");
  const [subjectId, setSubjectId] = useState<number | "">("");

  const canSubmit = name.trim().length > 0 && subjectId !== "";

  const submit = () => {
    if (!canSubmit) return;
    onSubmit({ name: name.trim(), subjectId: Number(subjectId) });
  };

  const handleClose = () => {
    setName("");
    setSubjectId("");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={handleClose}
      title={t("form.createTitle")}
      subtitle={t("form.createSubtitle")}
      icon={<Layers size={18} />}
      closeLabel={t("form.cancel")}
      footer={
        <>
          <Button variant="secondary" icon={<X size={14} />} onClick={handleClose}>{t("form.cancel")}</Button>
          <Button variant="primary" icon={<Check size={14} />} disabled={!canSubmit} loading={isSubmitting} onClick={submit}>
            {t("form.create")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-txt-2">{t("form.nameLabel")}</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("form.namePlaceholder")}
            maxLength={200}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-txt-2">{t("form.subjectLabel")}</label>
          <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value ? Number(e.target.value) : "")}>
            <option value="">{t("form.subjectPlaceholder")}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} {s.academicYear}</option>
            ))}
          </Select>
        </div>

        <FormError message={error ?? ""} />
      </div>
    </BaseModal>
  );
}
