import { useTranslation } from "react-i18next";
import { Check, X } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Edit, Plus } from "../../../shared/components/icons";
import { getAcademicYearOptions, getCurrentAcademicYear } from "../../../utils/academicYear";
import { smerStyle } from "../../../config/smerConfig";

const YEAR_OPTIONS = getAcademicYearOptions(2, 2);

// Study program codes — kept as local constants since subjects use the smer string directly
const DEFAULT_SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];
const SMER_OPTIONS = DEFAULT_SMERS.map((s) => ({ value: s, label: s }));

interface Props {
  mode: "create" | "edit";
  name: string;
  code: string;
  academicYear: string;
  absenceThreshold: number;
  smer?: string;
  loading: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onAcademicYearChange: (v: string) => void;
  onThresholdChange: (v: number) => void;
  onSmerChange?: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function SubjectForm({
  mode, name, code, academicYear, absenceThreshold, smer = "PR", loading,
  onNameChange, onCodeChange, onAcademicYearChange, onThresholdChange, onSmerChange,
  onSubmit, onCancel,
}: Props) {
  const { t } = useTranslation("subjects");
  const currentYear = getCurrentAcademicYear();
  const smerBadge = smer ? smerStyle(smer) : null;

  return (
    <div className="card border-2 border-primary-200">
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          {mode === "edit" ? <Edit size={18} className="text-primary-600" /> : <Plus size={18} className="text-primary-600" />}
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">{mode === "edit" ? t("form.editTitle") : t("form.createTitle")}</h3>
          <p className="text-xs text-primary-600 mt-0.5">{t("form.subtitle")}</p>
        </div>
      </div>

      <div className="space-y-3">
        {/* Naziv — pun red */}
        <div>
          <label className="label">{t("form.nameLabel")}</label>
          <input className="input-field w-full" placeholder={t("form.namePlaceholder")} value={name} onChange={(e) => onNameChange(e.target.value)} />
        </div>

        {/* Ostali atributi — 4 kolone na većim ekranima */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label">{t("form.codeLabel")}</label>
            <input className="input-field w-full" placeholder={t("form.codePlaceholder")} value={code} onChange={(e) => onCodeChange(e.target.value.toUpperCase())} />
          </div>
          <div>
            <label className="label">{t("form.academicYearLabel")}</label>
            <select className="input-field w-full" value={academicYear || currentYear} onChange={(e) => onAcademicYearChange(e.target.value)}>
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>{y}{y === currentYear ? ` ${t("form.currentYear")}` : ""}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t("form.absenceThresholdLabel")}</label>
            <input className="input-field w-full" type="number" min={0} max={999} step={1} placeholder={t("form.absencePlaceholder")}
              value={absenceThreshold} onChange={(e) => onThresholdChange(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <label className="label">{t("form.majorLabel")}</label>
            {mode === "create" ? (
              <div className="flex items-center gap-2">
                <select
                  className="input-field w-full"
                  value={smer}
                  onChange={(e) => onSmerChange?.(e.target.value)}
                >
                  {SMER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                {smerBadge && (
                  <span className={`shrink-0 px-2 py-0.5 rounded-md text-xs font-semibold ${smerBadge.bg} ${smerBadge.text}`}>
                    {smer}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 h-9.5 rounded-lg bg-gray-50 border border-gray-200">
                <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${smerBadge?.bg} ${smerBadge?.text}`}>{smer}</span>
                <span className="ml-auto text-[10px] font-medium text-amber-600">{t("form.majorReadonly")}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <Button variant="primary" onClick={onSubmit} disabled={!name.trim() || !code.trim() || !academicYear} loading={loading} icon={<Check size={14} />} className="w-1/2 sm:w-auto">
          {mode === "edit" ? t("form.savingChanges") : t("form.confirm")}
        </Button>
        <Button className="w-1/2 sm:w-auto" variant="secondary" onClick={onCancel} icon={<X size={14} />}>{t("form.cancel")}</Button>
      </div>
    </div>
  );
}
