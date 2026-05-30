import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { Book, Plus, Check, X, Ban, CheckCircle } from "../../shared/components/icons";
import { facultyManagerService, type StudyProgram } from "../../features/facultyManager/services/facultyManagerService";
import { Field } from "../../features/admin/components/Field";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { adminInputClass as iS } from "../../features/admin/components/adminFormStyles";

const EMPTY_FORM = { name: "", shortName: "", fullName: "", englishName: "" };

export default function FMStudyProgramsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmToggle, setConfirmToggle] = useState<StudyProgram | null>(null);

  const { data: programs = [], isLoading } = useQuery<StudyProgram[]>({
    queryKey: ["fm", "study-programs"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => facultyManagerService.createStudyProgram({
      name: form.name,
      shortName: form.shortName,
      fullName: form.fullName || undefined,
      englishName: form.englishName || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "study-programs"] });
      setShowCreate(false);
      setForm(EMPTY_FORM);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (sp: StudyProgram) => facultyManagerService.setStudyProgramActive(sp.id, !sp.isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "study-programs"] });
      setConfirmToggle(null);
    },
  });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<Book size={18} />}
          title={t("fm.studyPrograms.title")}
          subtitle={t("fm.studyPrograms.subtitle")}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); }}>
              {showCreate ? t("fm.studyPrograms.toggleClose") : t("fm.studyPrograms.toggleOpen")}
            </Button>
          }
        />

        <InfoBanner text={t("fm.studyPrograms.info")} />

        {showCreate && (
          <div className="border-2 border-primary-300/40 bg-ink-200 p-5 space-y-4 animate-fade-in-up">
            <SectionHeader num="+" title={t("fm.studyPrograms.newTitle").toUpperCase()} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t("fm.studyPrograms.fields.name")}>
                <input className={iS} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label={t("fm.studyPrograms.fields.shortName")}>
                <input className={iS} maxLength={20} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
              </Field>
              <Field label={`${t("fm.studyPrograms.fields.fullName")} ${t("fm.studyPrograms.fields.optional")}`}>
                <input className={iS} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </Field>
              <Field label={`${t("fm.studyPrograms.fields.englishName")} ${t("fm.studyPrograms.fields.optional")}`}>
                <input className={iS} value={form.englishName} onChange={(e) => setForm({ ...form, englishName: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" size="xs" icon={<X size={12} />} onClick={() => { setShowCreate(false); setForm(EMPTY_FORM); }}>
                {t("departments.cancelLabel")}
              </Button>
              <Button
                variant="primary" size="xs" icon={<Check size={12} />}
                onClick={() => createMutation.mutate()}
                loading={createMutation.isPending}
                disabled={!form.name.trim() || !form.shortName.trim()}
              >
                {t("departments.saveLabel")}
              </Button>
            </div>
          </div>
        )}

        <section>
          <SectionHeader num="01" title={t("fm.studyPrograms.section")} />
          <div className="border border-border">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {[
                    t("fm.studyPrograms.columns.short"),
                    t("fm.studyPrograms.columns.name"),
                    t("fm.studyPrograms.columns.fullName"),
                    t("fm.studyPrograms.columns.english"),
                    t("fm.studyPrograms.columns.status"),
                    t("fm.studyPrograms.columns.actions"),
                  ].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-txt-4 text-sm font-mono">{tc("common.loading")}</td></tr>
                ) : programs.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("fm.studyPrograms.empty")}</td></tr>
                ) : programs.map((sp) => (
                  <tr key={sp.id} className="border-t border-border transition-colors hover:bg-ink-300/50">
                    <td className={`px-4 py-3 font-mono text-[11px] font-bold text-primary-300 uppercase tracking-wider ${!sp.isActive ? "opacity-50" : ""}`}>{sp.shortName}</td>
                    <td className={`px-4 py-3 font-semibold text-txt-1 text-[13px] ${!sp.isActive ? "opacity-50" : ""}`}>{sp.name}</td>
                    <td className={`px-4 py-3 text-txt-3 text-[12px] ${!sp.isActive ? "opacity-50" : ""}`}>{sp.fullName ?? "—"}</td>
                    <td className={`px-4 py-3 text-txt-3 text-[12px] ${!sp.isActive ? "opacity-50" : ""}`}>{sp.englishName ?? "—"}</td>
                    <td className={`px-4 py-3 ${!sp.isActive ? "opacity-50" : ""}`}>
                      <span className={`font-mono text-[9px] tracking-[.12em] uppercase px-2 py-0.5 ${sp.isActive ? "bg-emerald-500/15 text-emerald-400" : "bg-ink-400 text-txt-4"}`}>
                        {sp.isActive ? t("shared.status.active") : t("shared.status.inactive")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant={sp.isActive ? "outline-danger" : "outline-success"}
                        size="xs"
                        icon={sp.isActive ? <Ban size={12} /> : <CheckCircle size={12} />}
                        onClick={() => setConfirmToggle(sp)}
                      >
                        {sp.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive
            ? t("fm.studyPrograms.confirm.deactivateTitle", { name: confirmToggle.name })
            : t("fm.studyPrograms.confirm.activateTitle", { name: confirmToggle.name })}
          description={confirmToggle.isActive
            ? t("fm.studyPrograms.confirm.deactivateDesc")
            : t("fm.studyPrograms.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate")}
          danger={!!confirmToggle.isActive}
          icon={<Book size={16} />}
          loading={toggleMutation.isPending}
          onConfirm={() => toggleMutation.mutate(confirmToggle)}
          onCancel={() => setConfirmToggle(null)}
        />
      )}
    </Layout>
  );
}
