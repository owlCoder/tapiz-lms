import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Book, Button, ConfirmDialog, EmptyState, Input, Plus } from "@tapizlabs/ui";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { FormDialog } from "../../shared/components/ui/FormDialog";
import { facultyManagerService, StudyProgramTable, type FMStudentRow, type StudyProgram } from "../../features/facultyManager";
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

  const { data: students = [] } = useQuery<FMStudentRow[]>({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data as FMStudentRow[]),
  });
  const studentsByProgram = new Map<string, number>();
  for (const student of students) if (student.smer) studentsByProgram.set(student.smer, (studentsByProgram.get(student.smer) ?? 0) + 1);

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
    <div className="flex flex-col gap-3 pb-6">
      <ScreenTitle title={t("fm.studyPrograms.title")} subtitle={t("fm.studyPrograms.subtitle")}>
        <Button variant="primary" icon={<Plus size={14} />} onClick={() => setShowCreate(true)}>
          {t("fm.studyPrograms.toggleOpen")}
        </Button>
      </ScreenTitle>

      <section className="overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
        <div data-help="search" className="border-b border-(--tapiz-card-border) p-3">
          <div className="sm:max-w-sm">
            <ListSearchInput value={query} onChange={setQuery} placeholder={t("fm.studyPrograms.searchPlaceholder")} />
          </div>
        </div>
        <div data-help="table">
          {isLoading ? (
            <PageLoadingState size="compact" />
          ) : filtered.length === 0 ? (
            <EmptyState
              size="compact"
              surface={false}
              icon={<Book size={20} />}
              title={query.trim() ? t("fm.studyPrograms.noMatches") : t("fm.studyPrograms.empty")}
              description={query.trim() ? t("fm.studyPrograms.noMatchesDesc") : t("fm.studyPrograms.emptyDesc")}
            />
          ) : (
            <StudyProgramTable programs={filtered} students={studentsByProgram} onEdit={openEdit} onToggle={setConfirmToggle} />
          )}
        </div>
      </section>

      {showCreate || editing ? (
        <FormDialog
          title={editing ? t("fm.studyPrograms.editTitle", { name: editing.name }) : t("fm.studyPrograms.newTitle")}
          subtitle={editing ? t("fm.studyPrograms.editSubtitle") : t("fm.studyPrograms.newSubtitle")}
          icon={<Book size={18} />}
          saveLabel={t("departments.saveLabel")}
          cancelLabel={t("departments.cancelLabel")}
          saving={createMutation.isPending || updateMutation.isPending}
          disabled={!form.name.trim() || !form.shortName.trim()}
          onSubmit={() => (editing ? updateMutation.mutate(editing.id) : createMutation.mutate())}
          onClose={closePanel}
        >
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <label className="block text-xs font-semibold text-txt-2">
              {t("fm.studyPrograms.fields.name")}
              <Input className="mt-1.5" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold text-txt-2">
              {t("fm.studyPrograms.fields.shortName")}
              <Input className="mt-1.5" maxLength={20} value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
            </label>
          </div>
          <label className="block text-xs font-semibold text-txt-2">
            {t("fm.studyPrograms.fields.fullName")} {t("fm.studyPrograms.fields.optional")}
            <Input className="mt-1.5" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </label>
          <label className="block text-xs font-semibold text-txt-2">
            {t("fm.studyPrograms.fields.englishName")} {t("fm.studyPrograms.fields.optional")}
            <Input className="mt-1.5" value={form.englishName} onChange={(e) => setForm({ ...form, englishName: e.target.value })} />
          </label>
        </FormDialog>
      ) : null}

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
    </div>
  );
}

