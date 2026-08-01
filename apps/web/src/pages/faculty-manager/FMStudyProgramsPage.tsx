import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SectionHeader } from "../../features/dashboard";
import { Button } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Book, Plus, Check, X, Edit } from "@tapizlabs/ui";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { COMPACT_CARD_GRID_CLASSNAME } from "../../shared/components/ui/listRowStyles";
import { StudyProgramCard } from "../../features/facultyManager/components/StudyProgramCard";
import { facultyManagerService, type StudyProgram } from "../../features/facultyManager";
import { Field } from "../../features/admin";
import { InfoBanner } from "../../features/admin";
import { adminInputClass as iS } from "../../features/admin";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

const EMPTY_FORM = { name: "", shortName: "", fullName: "", englishName: "" };

export default function FMStudyProgramsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  /** Non-null while editing an existing program; the SidePanel is shared with create. */
  const [editing, setEditing] = useState<StudyProgram | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmToggle, setConfirmToggle] = useState<StudyProgram | null>(null);
  const [query, setQuery] = useState("");

  const closePanel = () => {
    setShowCreate(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const openEdit = (sp: StudyProgram) => {
    setEditing(sp);
    setForm({
      name: sp.name,
      shortName: sp.shortName,
      fullName: sp.fullName ?? "",
      englishName: sp.englishName ?? "",
    });
  };

  const { data: programs = [], isLoading } = useQuery<StudyProgram[]>({
    queryKey: ["fm", "study-programs"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return programs;
    return programs.filter((sp) =>
      [sp.shortName, sp.name, sp.fullName, sp.englishName]
        .some((field) => field?.toLowerCase().includes(needle)),
    );
  }, [programs, query]);

  const createMutation = useMutation({
    mutationFn: () => facultyManagerService.createStudyProgram({
      name: form.name,
      shortName: form.shortName,
      fullName: form.fullName || undefined,
      englishName: form.englishName || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "study-programs"] });
      closePanel();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.updateStudyProgram(id, {
      name: form.name,
      shortName: form.shortName,
      fullName: form.fullName || null,
      englishName: form.englishName || null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "study-programs"] });
      closePanel();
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
          <SectionHeader title={t("fm.studyPrograms.section")} />
          <div className="mt-4 space-y-4">
            <ListSearchInput
              value={query}
              onChange={setQuery}
              placeholder={t("fm.studyPrograms.searchPlaceholder")}
              className="max-w-sm"
            />

            {isLoading ? (
              <PageLoadingState size="compact" />
            ) : filtered.length === 0 ? (
              <TableEmptyState
                glyph={query.trim() ? "search" : "knowledge"}
                message={query.trim() ? t("fm.studyPrograms.noMatches") : t("fm.studyPrograms.empty")}
                description={query.trim() ? t("fm.studyPrograms.noMatchesDesc") : t("fm.studyPrograms.emptyDesc")}
              />
            ) : (
              <div className={COMPACT_CARD_GRID_CLASSNAME}>
                {filtered.map((sp) => (
                  <StudyProgramCard
                    key={sp.id}
                    program={sp}
                    onEdit={openEdit}
                    onToggle={setConfirmToggle}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <SidePanel
        isOpen={showCreate || !!editing}
        onClose={closePanel}
        title={editing ? t("fm.studyPrograms.editTitle", { name: editing.name }) : t("fm.studyPrograms.newTitle")}
        subtitle={editing ? t("fm.studyPrograms.editSubtitle") : t("fm.studyPrograms.newSubtitle")}
        icon={editing ? <Edit size={18} className="text-primary-300" /> : <Plus size={18} className="text-primary-300" />}
        closeLabel={t("departments.cancelLabel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              variant="primary" fullWidth icon={<Check size={14} />}
              onClick={() => (editing ? updateMutation.mutate(editing.id) : createMutation.mutate())}
              loading={createMutation.isPending || updateMutation.isPending}
              disabled={!form.name.trim() || !form.shortName.trim()}
            >
              {t("departments.saveLabel")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={closePanel}>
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

