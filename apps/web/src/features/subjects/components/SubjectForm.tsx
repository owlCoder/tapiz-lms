import { useTranslation } from "react-i18next";
import { Check, Select, X } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { Edit, Plus } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { getAcademicYearOptions, getCurrentAcademicYear } from "../../../utils/academicYear";
import { smerStyle } from "../../../config/smerConfig";
import { ALL_SESSION_TYPES } from "../../../constants/SessionTypes";
import type { Subject } from "../../../shared/models/Subject";
import type { StudyProgram } from "../../facultyManager";
import { TemplateSubjectPicker } from "./TemplateSubjectPicker";
import { TemplateAssistantChecklist } from "./TemplateAssistantChecklist";
import { TemplateCopyOptions } from "./TemplateCopyOptions";
import type { SubjectTemplateCopyOptions, SubjectTemplatePreview } from "@tapizlabs/sdk/subjects";

const YEAR_OPTIONS = getAcademicYearOptions(2, 2);

/** Fond-časova session types (Pravilnik Član 4.2: predavanja/auditorne/računarske vežbe). */
const WEEKLY_HOURS_TYPES = ["lecture", "exercise_auditory", "exercise_computer"] as const;

// Study program codes - kept as local constants since subjects use the smer string directly
const DEFAULT_SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];
const SMER_OPTIONS = DEFAULT_SMERS.map((s) => ({ value: s, label: s }));

interface Props {
  isOpen: boolean;
  mode: "create" | "edit";
  name: string;
  code: string;
  academicYear: string;
  absenceThreshold: number;
  sessionTypeLimits: Record<string, number>;
  weeklyHours: Record<string, number>;
  studyProgramId: number | null;
  studyPrograms?: StudyProgram[];
  minAttendancePct: number | null;
  qrRotateIntervalSec: number | null;
  smer?: string;
  loading: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onAcademicYearChange: (v: string) => void;
  onThresholdChange: (v: number) => void;
  onLimitsChange: (v: Record<string, number>) => void;
  onWeeklyHoursChange: (v: Record<string, number>) => void;
  onStudyProgramIdChange: (v: number | null) => void;
  onMinAttendancePctChange: (v: number | null) => void;
  onQrRotateIntervalSecChange: (v: number | null) => void;
  onSmerChange?: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  templateSubjects?: Subject[];
  templateSubjectId?: number | null;
  selectedTemplateAssistantIds?: Set<number>;
  onApplyTemplate?: (subject: Subject | null) => void;
  onToggleTemplateAssistant?: (assistantId: number) => void;
  templateCopyOptions?: Required<SubjectTemplateCopyOptions>;
  templatePreview?: SubjectTemplatePreview | null;
  templatePreviewLoading?: boolean;
  templatePreviewError?: boolean;
  onRetryTemplatePreview?: () => void;
  onTemplateCopyOptionChange?: (key: keyof SubjectTemplateCopyOptions, value: boolean) => void;
}

export function SubjectForm({
  isOpen, mode, name, code, academicYear, absenceThreshold, sessionTypeLimits, weeklyHours, studyProgramId, studyPrograms = [], minAttendancePct, qrRotateIntervalSec, smer = "PR", loading,
  onNameChange, onCodeChange, onAcademicYearChange, onThresholdChange, onLimitsChange, onWeeklyHoursChange, onStudyProgramIdChange, onMinAttendancePctChange, onQrRotateIntervalSecChange, onSmerChange,
  onSubmit, onCancel,
  templateSubjects = [], templateSubjectId = null, selectedTemplateAssistantIds = new Set(),
  onApplyTemplate, onToggleTemplateAssistant,
  templateCopyOptions, templatePreview = null, templatePreviewLoading = false, templatePreviewError = false, onRetryTemplatePreview, onTemplateCopyOptionChange,
}: Props) {
  const { t } = useTranslation("subjects");
  const currentYear = getCurrentAcademicYear();
  const smerBadge = smer ? smerStyle(smer) : null;

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={mode === "edit" ? t("form.editTitle") : t("form.createTitle")}
      subtitle={t("form.subtitle")}
      icon={mode === "edit" ? <Edit size={18} className="text-primary-300" /> : <Plus size={18} className="text-primary-300" />}
      closeLabel={t("form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button variant="primary" fullWidth onClick={onSubmit} disabled={!name.trim() || !code.trim() || !academicYear} loading={loading} icon={<Check size={14} />}>
            {mode === "edit" ? t("form.savingChanges") : t("form.confirm")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onCancel} icon={<X size={14} />}>{t("form.cancel")}</Button>
        </div>
      }
    >
      <div className="space-y-3">
        {mode === "create" && onApplyTemplate ? (
          <>
            <TemplateSubjectPicker
              subjects={templateSubjects}
              templateSubjectId={templateSubjectId}
              onPick={onApplyTemplate}
            />
            {templateSubjectId !== null && onToggleTemplateAssistant ? (
              <TemplateAssistantChecklist
                templateSubjectId={templateSubjectId}
                selectedAssistantIds={selectedTemplateAssistantIds}
                onToggle={onToggleTemplateAssistant}
              />
            ) : null}
            {templateSubjectId !== null && templateCopyOptions && onTemplateCopyOptionChange ? (
              <TemplateCopyOptions options={templateCopyOptions} preview={templatePreview} loading={templatePreviewLoading} failed={templatePreviewError} onRetry={onRetryTemplatePreview ?? (() => undefined)} onChange={onTemplateCopyOptionChange} />
            ) : null}
          </>
        ) : null}
        {/* Naziv - pun red */}
        <div>
          <label className="label">{t("form.nameLabel")}</label>
          <input className="input-field w-full" placeholder={t("form.namePlaceholder")} value={name} onChange={(e) => onNameChange(e.target.value)} />
        </div>

        {/* Ostali atributi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">{t("form.codeLabel")}</label>
            <input className="input-field w-full" placeholder={t("form.codePlaceholder")} value={code} onChange={(e) => onCodeChange(e.target.value.toUpperCase())} />
          </div>
          <div>
            <label className="label">{t("form.academicYearLabel")}</label>
            <Select className="input-field w-full" value={academicYear || currentYear} onChange={(e) => onAcademicYearChange(e.target.value)}>
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>{y}{y === currentYear ? ` ${t("form.currentYear")}` : ""}</option>
              ))}
            </Select>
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
                <Select
                  className="input-field w-full"
                  value={smer}
                  onChange={(e) => onSmerChange?.(e.target.value)}
                >
                  {SMER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </Select>
                {smerBadge && (
                  <span className={`shrink-0 px-2 py-0.5 text-xs font-semibold ${smerBadge.bg} ${smerBadge.text}`}>
                    {smer}
                  </span>
                )}
              </div>
            ) : (
              <div className="rounded-lg flex items-center gap-2 px-3 h-9.5 border border-border bg-ink-200">
                <span className={`px-2 py-0.5 text-xs font-semibold ${smerBadge?.bg} ${smerBadge?.text}`}>{smer}</span>
                <span className="ml-auto text-3xs font-medium text-warn">{t("form.majorReadonly")}</span>
              </div>
            )}
          </div>
        </div>
        {/* Min. % prisustva - pun red, izdvojeno jer nosi duz podnaslov koji lomi 2-kolonski grid */}
        <div>
          <label className="label">{t("form.minAttendancePctLabel")}</label>
          <input className="input-field w-full" type="number" min={0} max={100} step={1} placeholder={t("form.minAttendancePctPlaceholder")}
            value={minAttendancePct ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") { onMinAttendancePctChange(null); return; }
              onMinAttendancePctChange(Math.min(100, Math.max(0, Number(raw))));
            }} />
          <p className="text-2xs text-txt-4 mt-1">{t("form.minAttendancePctHint")}</p>
        </div>
        {/* Interval rotacije QR koda - pun red, hint objasnjava sta prazno polje znaci */}
        <div>
          <label className="label">{t("form.qrRotateIntervalLabel")}</label>
          <input className="input-field w-full" type="number" min={10} max={300} step={5} placeholder={t("form.qrRotateIntervalPlaceholder")}
            value={qrRotateIntervalSec ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") { onQrRotateIntervalSecChange(null); return; }
              onQrRotateIntervalSecChange(Math.min(300, Math.max(10, Number(raw))));
            }} />
          <p className="text-2xs text-txt-4 mt-1">{t("form.qrRotateIntervalHint")}</p>
        </div>
        {/* Izostanci po tipu nastave */}
        <div>
          <label className="label mb-1.5 block">{t("form.sessionTypeLimitsLabel")}</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ALL_SESSION_TYPES.map((type) => (
              <div key={type}>
                <label className="text-2xs font-semibold text-txt-4 block mb-1 truncate" title={type}>{type}</label>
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
          <p className="text-2xs text-txt-4 mt-1.5">{t("form.limitsHint")}</p>
        </div>
        {/* Nedeljni fond časova (npr. 2+2+0) — koristi generator rasporeda za automatsko kreiranje termina. */}
        <div>
          <label className="label mb-1.5 block">{t("form.weeklyHoursLabel")}</label>
          <div className="grid grid-cols-3 gap-2">
            {WEEKLY_HOURS_TYPES.map((type) => (
              <div key={type}>
                <label className="text-2xs font-semibold text-txt-4 block mb-1 truncate" title={t(`form.weeklyHoursType.${type}`)}>
                  {t(`form.weeklyHoursType.${type}`)}
                </label>
                <input
                  className="input-field w-full"
                  type="number"
                  min={0}
                  max={20}
                  step={1}
                  placeholder="0"
                  value={weeklyHours[type] ?? ""}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value));
                    const next = { ...weeklyHours };
                    if (val === 0) delete next[type];
                    else next[type] = val;
                    onWeeklyHoursChange(next);
                  }}
                />
              </div>
            ))}
          </div>
          <p className="text-2xs text-txt-4 mt-1.5">{t("form.weeklyHoursHint")}</p>
        </div>
        {studyPrograms.length > 0 && (
          <div>
            <label className="label mb-1.5 block">{t("form.studyProgramLabel")}</label>
            <Select
              className="input-field w-full"
              value={studyProgramId ?? ""}
              onChange={(e) => onStudyProgramIdChange(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{t("form.studyProgramNone")}</option>
              {studyPrograms.map((sp) => (
                <option key={sp.id} value={sp.id}>{sp.name}</option>
              ))}
            </Select>
            <p className="text-2xs text-txt-4 mt-1.5">{t("form.studyProgramHint")}</p>
          </div>
        )}
      </div>
    </SidePanel>
  );
}
