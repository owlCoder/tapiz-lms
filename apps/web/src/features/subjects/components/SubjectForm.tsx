import { useTranslation } from "react-i18next";
import { Check, X } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Edit, Plus } from "../../../shared/components/icons";
import { getAcademicYearOptions, getCurrentAcademicYear } from "../../../utils/academicYear";
import { smerStyle } from "../../../config/smerConfig";
import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";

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
  sessionTypeLimits: Record<string, number>;
  smer?: string;
  loading: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onAcademicYearChange: (v: string) => void;
  onThresholdChange: (v: number) => void;
  onLimitsChange: (v: Record<string, number>) => void;
  onSmerChange?: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function SubjectForm({
  mode, name, code, academicYear, absenceThreshold, sessionTypeLimits, smer = "PR", loading,
  onNameChange, onCodeChange, onAcademicYearChange, onThresholdChange, onLimitsChange, onSmerChange,
  onSubmit, onCancel,
}: Props) {
  const { t } = useTranslation("subjects");
  const currentYear = getCurrentAcademicYear();
  const smerBadge = smer ? smerStyle(smer) : null;

  return (
    <div className="form-panel">
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 bg-primary-300/10">
          {mode === "edit" ? <Edit size={18} className="text-primary-300" /> : <Plus size={18} className="text-primary-300" />}
        </div>
        <div>
          <h3 className="text-base font-semibold text-txt-1">{mode === "edit" ? t("form.editTitle") : t("form.createTitle")}</h3>
          <p className="text-xs text-primary-300 mt-0.5">{t("form.subtitle")}</p>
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
                  <span className={`shrink-0 px-2 py-0.5 text-xs font-semibold ${smerBadge.bg} ${smerBadge.text}`}>
                    {smer}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 h-9.5 border border-border bg-ink-300">
                <span className={`px-2 py-0.5 text-xs font-semibold ${smerBadge?.bg} ${smerBadge?.text}`}>{smer}</span>
                <span className="ml-auto text-[10px] font-medium text-warn">{t("form.majorReadonly")}</span>
              </div>
            )}
          </div>
        </div>
        {/* Izostanci po tipu nastave */}
        <div>
          <label className="label mb-1.5 block">{t("form.sessionTypeLimitsLabel")}</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {ALL_SESSION_TYPES.map((type) => (
              <div key={type}>
                <label className="font-mono text-[9.5px] tracking-widest uppercase text-txt-4 block mb-1 truncate" title={type}>{type}</label>
                <input
                  className="input-field w-full"
                  type="number"
                  min={0}
                  max={99}
                  step={1}
                  placeholder="0"
                  value={sessionTypeLimits[type] ?? ""}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value));
                    const next = { ...sessionTypeLimits };
                    if (val === 0) delete next[type];
                    else next[type] = val;
                    onLimitsChange(next);
                  }}
                />
              </div>
            ))}
          </div>
          <p className="font-mono text-[10px] text-txt-4 mt-1.5">0 ili prazno = neograničeno</p>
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
