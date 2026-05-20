import { useState } from "react";
import { useTranslation } from "react-i18next";
import { subjectService } from "../../../../features/subjects/services/subjectService";
import { getCurrentAcademicYear } from "../../../../utils/academicYear";
import { CheckCircle, Alert, ChevronRight } from "../../../../shared/components/icons";

interface SubjectStepProps {
  onNext: (subjectId: number, subjectName: string) => void;
  existingSubjectId?: number;
  existingSubjectName?: string;
}

export function SubjectStep({ onNext, existingSubjectId, existingSubjectName }: SubjectStepProps) {
  const { t } = useTranslation("onboarding");
  const [name, setName]           = useState("");
  const [code, setCode]           = useState("");
  const [threshold, setThreshold] = useState(30);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");

  const handleCreate = async () => {
    if (!name.trim() || !code.trim()) { setError(t("subject.errorRequired")); return; }
    setLoading(true);
    setError("");
    try {
      const res = await subjectService.create(name, code, getCurrentAcademicYear(), threshold);
      onNext(res.data.id, res.data.name);
    } catch (e: unknown) {
      const ax = e as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? t("subject.errorDefault"));
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      {existingSubjectId && existingSubjectName && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
          <CheckCircle size={16} className="text-emerald-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">{t("subject.alreadyExists")}</p>
            <p className="text-xs text-emerald-700 mt-0.5"><strong>{existingSubjectName}</strong> — {t("subject.alreadyExistsDesc", { name: existingSubjectName })}</p>
          </div>
        </div>
      )}
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">{t("subject.nameLabel")}</label>
          <input className="input-field w-full text-sm" placeholder={t("subject.namePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{t("subject.codeLabel")}</label>
            <input className="input-field w-full text-sm" placeholder={t("subject.codePlaceholder")} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={20} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">{t("subject.thresholdLabel")}</label>
            <input type="number" className="input-field w-full text-sm" min={1} max={50} value={threshold} onChange={(e) => setThreshold(parseInt(e.target.value) || 30)} />
          </div>
        </div>
      </div>
      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 flex gap-x-2"><Alert size={16} /> {error}</p>}
      <div className="flex flex-col gap-2">
        <button onClick={handleCreate} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? (<><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />{t("subject.creating")}</>) : (<>{t("subject.create")} <ChevronRight size={16} /></>)}
        </button>
        {existingSubjectId && existingSubjectName && (
          <button onClick={() => onNext(existingSubjectId, existingSubjectName)} className="btn-secondary w-full">{t("subject.continueWith", { name: existingSubjectName })}</button>
        )}
      </div>
    </div>
  );
}
