import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SectionHeader } from "../../features/dashboard";
import { Button } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Surface } from "@tapizlabs/ui";
import { Book, Plus, Check, X, Ban, CheckCircle } from "@tapizlabs/ui";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";
import { facultyManagerService, type StudyProgram } from "../../features/facultyManager";
import { Field } from "../../features/admin";
import { InfoBanner } from "../../features/admin";
import { adminInputClass as iS } from "../../features/admin";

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
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<Book size={18} />}
          title={t("fm.studyPrograms.title")}
          subtitle={t("fm.studyPrograms.subtitle")}
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreate(true)}>
              {t("fm.studyPrograms.toggleOpen")}
            </Button>
          }
          aside={<InfoBanner text={t("fm.studyPrograms.info")} />}
        />

        <section>
          <SectionHeader num="01" title={t("fm.studyPrograms.section")} />
          <Surface radius="xl" padding="none" className="mt-4 max-w-full overflow-hidden border-border/60">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border/60 bg-ink-300">
                  {[
                    t("fm.studyPrograms.columns.short"),
                    t("fm.studyPrograms.columns.name"),
                    t("fm.studyPrograms.columns.fullName"),
                    t("fm.studyPrograms.columns.english"),
                    t("fm.studyPrograms.columns.status"),
                    t("fm.studyPrograms.columns.actions"),
                  ].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-[11px] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-txt-4 text-sm">{tc("common.loading")}</td></tr>
                ) : programs.length === 0 ? (
                  <tr><td colSpan={6}><TableEmptyState icon={<Book size={28} className="text-txt-3" />} message={t("fm.studyPrograms.empty")} /></td></tr>
                ) : programs.map((sp) => (
                  <tr key={sp.id} className="border-t border-border transition-colors hover:bg-ink-300/50">
                    <td className={`px-4 py-3 text-[11px] font-bold text-primary-300 ${!sp.isActive ? "opacity-50" : ""}`}>{sp.shortName}</td>
                    <td className={`px-4 py-3 font-semibold text-txt-1 text-[13px] ${!sp.isActive ? "opacity-50" : ""}`}>{sp.name}</td>
                    <td className={`px-4 py-3 text-txt-3 text-[12px] ${!sp.isActive ? "opacity-50" : ""}`}>{sp.fullName ?? "-"}</td>
                    <td className={`px-4 py-3 text-txt-3 text-[12px] ${!sp.isActive ? "opacity-50" : ""}`}>{sp.englishName ?? "-"}</td>
                    <td className={`px-4 py-3 ${!sp.isActive ? "opacity-50" : ""}`}>
                      <span className={`inline-flex items-center rounded-full text-[11px] font-semibold px-2 py-0.5 ${sp.isActive ? "bg-good/15 text-good" : "bg-ink-400 text-txt-4"}`}>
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
          </Surface>
        </section>
      </div>

      <SidePanel
        isOpen={showCreate}
        onClose={() => { setShowCreate(false); setForm(EMPTY_FORM); }}
        title={t("fm.studyPrograms.newTitle")}
        subtitle={t("fm.studyPrograms.newSubtitle")}
        icon={<Plus size={18} className="text-primary-300" />}
        closeLabel={t("departments.cancelLabel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              variant="primary" fullWidth icon={<Check size={14} />}
              onClick={() => createMutation.mutate()}
              loading={createMutation.isPending}
              disabled={!form.name.trim() || !form.shortName.trim()}
            >
              {t("departments.saveLabel")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { setShowCreate(false); setForm(EMPTY_FORM); }}>
              {t("departments.cancelLabel")}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-4">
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
      </SidePanel>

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
    </>
  );
}


