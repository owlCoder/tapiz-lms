import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMySubjects, useSubjectStudents, useInactiveSubjects, useActivateSubject, useDeactivateSubject, useEnrollStudent, useUnenrollStudent } from "../../../features/subjects/hooks/useSubjectQueries";
import { qk } from "../../../shared/queryKeys";
import { subjectService } from "../../../features/subjects/services/subjectService";
import Layout from "../../../shared/components/layout/UILayout";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { useToast } from "../../../shared/hooks/useToast";
import { useSubjectForm } from "../../../features/subjects/hooks/useSubjectForm";
import { SubjectForm } from "../../../features/subjects/components/SubjectForm";
import { SubjectListPanel } from "../../../features/subjects/components/SubjectListPanel";
import { StudentSubject } from "../../../shared/models/StudentSubject";
import { Subject } from "../../../shared/models/Subject";
import { Book, Info, Plus, X } from "../../../shared/components/icons";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Button } from "../../../shared/components/ui/forms/Button";
import { useAvailableStudents } from "../../../features/subjects/hooks/useSubjectQueries";
import { SkeletonSubjectCard } from "../../../shared/components/ui/skeleton/CardSkeletons";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/PageSkeletons";
import { SubjectDetailPanel } from "../../../features/subjects/components/SubjectDetailPanel";

type PanelTab = "studenti" | "asistenti";
type SubjectTab = "aktivni" | "neaktivni";

const STUDENTS_PER_PAGE = 10;

export default function SubjectsPage() {
  const qc = useQueryClient();

  const { data: rawSubjects = [], isLoading } = useMySubjects();
  const { data: inactiveSubjects = [] } = useInactiveSubjects();

  // Sort by sortOrder to show user-defined order
  const subjects = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const activateSubject = useActivateSubject();
  const deactivateSubject = useDeactivateSubject();
  const enrollStudent = useEnrollStudent();
  const unenrollStudent = useUnenrollStudent();

  const [subjectTab, setSubjectTab] = useState<SubjectTab>("aktivni");
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Subject | null>(null);
  const [confirmActivate, setConfirmActivate] = useState<Subject | null>(null);
  const [enrollLoading, setEnrollLoading] = useState<number | null>(null);
  const [batchEnrollLoading, setBatchEnrollLoading] = useState(false);
  const [batchUnenrollLoading, setBatchUnenrollLoading] = useState(false);
  const [availablePage, setAvailablePage] = useState(1);
  const [enrolledPage, setEnrolledPage] = useState(1);
  const [panelTab, setPanelTab] = useState<PanelTab>("studenti");
  const { toast, showToast } = useToast();
  const form = useSubjectForm();

  const [availableFilters, setAvailableFilters] = useState({ smer: "", enrollmentYear: "", search: "" });

  const { data: enrolledStudents = [], isLoading: loadingEnrolled } =
    useSubjectStudents(selectedSubject?.id ?? null);

  const { data: availablePageResult, isLoading: loadingAvailableBase, isFetching: fetchingAvailable } =
    useAvailableStudents(
      selectedSubject?.id ?? null, availablePage, STUDENTS_PER_PAGE,
      {
        smer: availableFilters.smer || undefined,
        enrollmentYear: availableFilters.enrollmentYear ? Number(availableFilters.enrollmentYear) : undefined,
        search: availableFilters.search || undefined,
      },
    );

  const availableStudents = availablePageResult?.data ?? [];
  const availableTotalCount = availablePageResult?.total ?? 0;
  const availableTotalPages = availablePageResult?.totalPages ?? 1;
  const loadingAvailable = loadingAvailableBase || fetchingAvailable;

  const invalidateAvailableStudents = () => {
    if (!selectedSubject) return;
    qc.invalidateQueries({
      queryKey: qk.availableStudents(selectedSubject.id, availablePage, STUDENTS_PER_PAGE, {
        smer: availableFilters.smer || undefined,
        enrollmentYear: availableFilters.enrollmentYear ? Number(availableFilters.enrollmentYear) : undefined,
        search: availableFilters.search || undefined,
      }),
    });
  };

  const handleHover = (subjectId: number) => {
    qc.prefetchQuery({
      queryKey: qk.subjectStudents(subjectId),
      queryFn: () => subjectService.getStudents(subjectId).then((r) => r.data),
      staleTime: 60_000,
    });
  };

  const handleReorder = useCallback(async (orderedIds: number[]) => {
    try {
      await subjectService.reorder(orderedIds);
      qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => {
        if (!prev) return prev;
        return prev.map((s) => {
          const newOrder = orderedIds.indexOf(s.id);
          return newOrder >= 0 ? { ...s, sortOrder: newOrder } : s;
        });
      });
    } catch {
      showToast("Greška pri cuvanju redosleda predmeta", false);
    }
  }, [qc, showToast]);

  const handleActivate = () => {
    if (!confirmActivate) return;
    activateSubject.mutate(confirmActivate.id, {
      onSuccess: () => { if (selectedSubject?.id === confirmActivate.id) setSelectedSubject(null); showToast("Predmet aktiviran", true); setConfirmActivate(null); },
      onError: (e) => { showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška pri aktivaciji", false); setConfirmActivate(null); },
    });
  };

  const handleDeactivate = () => {
    if (!confirmDeactivate) return;
    deactivateSubject.mutate(confirmDeactivate.id, {
      onSuccess: () => { if (selectedSubject?.id === confirmDeactivate.id) setSelectedSubject(null); showToast("Predmet deaktiviran", true); setConfirmDeactivate(null); },
      onError: (e) => { showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška", false); setConfirmDeactivate(null); },
    });
  };

  const handleEnroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    enrollStudent.mutate({ subjectId: selectedSubject.id, studentId }, {
      onSuccess: () => { showToast("Student upisan", true); invalidateAvailableStudents(); },
      onError: (e) => showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška", false),
      onSettled: () => setEnrollLoading(null),
    });
  };

  const handleEnrollBulk = async (studentIds: number[]) => {
    if (!selectedSubject) return;
    setBatchEnrollLoading(true);
    try {
      const res = await subjectService.enrollStudentBulk(selectedSubject.id, studentIds);
      qc.invalidateQueries({ queryKey: qk.subjectStudents(selectedSubject.id) });
      invalidateAvailableStudents();
      showToast(res.data.message, true);
    } catch (e) {
      showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška pri grupnom upisu", false);
    } finally { setBatchEnrollLoading(false); }
  };

  const handleUnenroll = (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    unenrollStudent.mutate({ subjectId: selectedSubject.id, studentId }, {
      onSuccess: () => {
        qc.setQueryData<StudentSubject[]>(qk.subjectStudents(selectedSubject.id), (prev) => prev?.filter((ss) => ss.student.id !== studentId));
        invalidateAvailableStudents();
        showToast("Student ispisan", true);
      },
      onError: (e) => showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška", false),
      onSettled: () => setEnrollLoading(null),
    });
  };

  const handleBatchUnenroll = async (studentIds: number[]) => {
    if (!selectedSubject) return;
    setBatchUnenrollLoading(true);
    try {
      for (const studentId of studentIds) {
        await new Promise((resolve, reject) => {
          unenrollStudent.mutate({ subjectId: selectedSubject.id, studentId }, { onSuccess: resolve, onError: reject });
        });
      }
      invalidateAvailableStudents();
      showToast(`Uspešno ispisano ${studentIds.length} studenata`, true);
    } catch { showToast("Greška pri grupnom ispisu", false); }
    finally { setBatchUnenrollLoading(false); }
  };

  const handleToggleSelfEnrollment = async (subject: Subject, enabled: boolean) => {
    try {
      const updated = await subjectService.update(subject.id, { allowSelfEnrollment: enabled });
      qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => prev?.map((s) => s.id === subject.id ? updated.data : s));
      if (selectedSubject?.id === subject.id) setSelectedSubject(updated.data);
      showToast(enabled ? "Samostalni upis omogucen" : "Samostalni upis onemogucen", true);
    } catch {
      showToast("Greška pri promeni podešavanja upisa", false);
    }
  };

  const selectSubject = (s: Subject) => {
    setSelectedSubject(s); setPanelTab("studenti");
    setEnrolledPage(1); setAvailablePage(1);
    setAvailableFilters({ smer: "", enrollmentYear: "", search: "" });
  };

  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      {confirmDeactivate && (
        <ConfirmDialog icon={<X className="text-red-800" size={20} />} title="Arhiviranje predmeta" danger
          description={<>Predmet <span className="font-medium">{confirmDeactivate.name}</span> bice deaktiviran.</>}
          confirmLabel="Potvrdi" loading={deactivateSubject.isPending}
          onConfirm={handleDeactivate} onCancel={() => setConfirmDeactivate(null)} />
      )}
      {confirmActivate && (
        <ConfirmDialog icon={<Info className="text-primary-600" size={20} />} title="Aktiviranje predmeta"
          description={<>Predmet <span className="font-medium">{confirmActivate.name}</span> će biti ponovo aktiviran.</>}
          confirmLabel="Aktiviranje" loading={activateSubject.isPending}
          onConfirm={handleActivate} onCancel={() => setConfirmActivate(null)} />
      )}

      <div className="space-y-4 sm:space-y-5 px-2 sm:px-0" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isLoading ? (
          <>
            <SkeletonPageHeader />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
              <div className="space-y-3 sm:space-y-4">{[0, 1, 2].map((i) => <SkeletonSubjectCard key={i} />)}</div>
              <div className="card"><div className="h-full flex items-center justify-center py-12" /></div>
            </div>
          </>
        ) : (
          <>
            <PageHeader
              title="Predmeti"
              subtitle={`${subjects.length} aktivnih predmeta`}
              icon={<Book size={18} className="text-primary-600 mt-1 shrink-0" />}
              action={<Button variant="primary" onClick={form.startCreate} icon={<Plus size={14} />}>Novi predmet</Button>}
            />

            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
              <Info size={14} className="shrink-0 mt-0.5" />
              <p>
                Upravljajte predmetima — dodajte nove, uredujte podatke, menjajte redosled prevlacenjem i upravljajte
                upisom studenata. Kliknite na predmet za prikaz upisanih studenata i asistenata.
              </p>
            </div>

            {(form.showCreateForm || form.editingSubject) && (
              <div className="max-w-full overflow-x-auto">
                <SubjectForm
                  mode={form.editingSubject ? "edit" : "create"}
                  name={form.formName} code={form.formCode}
                  academicYear={form.formAcademicYear} absenceThreshold={form.formThreshold}
                  smer={form.editingSubject ? (form.editingSubject.smer ?? "") : form.formSmer}
                  loading={form.formLoading}
                  onNameChange={form.setFormName} onCodeChange={form.setFormCode}
                  onAcademicYearChange={form.setFormAcademicYear} onThresholdChange={form.setFormThreshold}
                  onSmerChange={form.setFormSmer}
                  onSubmit={form.editingSubject
                    ? () => form.handleUpdate(selectedSubject?.id, (updated, wasSelected) => {
                      qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => prev?.map((s) => s.id === updated.id ? updated : s));
                      if (wasSelected) setSelectedSubject(updated);
                      showToast("Predmet ažuriran", true);
                    }, (msg) => showToast(msg, false))
                    : () => form.handleCreate((s) => {
                      qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => [...(prev ?? []), s]);
                      showToast("Predmet kreiran", true);
                    }, (msg) => showToast(msg, false))
                  }
                  onCancel={form.cancelForm}
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-5">
              <div className="overflow-x-auto">
                <SubjectListPanel
                  subjects={subjects} inactiveSubjects={inactiveSubjects}
                  tab={subjectTab} selectedSubjectId={selectedSubject?.id ?? null}
                  onTabChange={(t) => { setSubjectTab(t); setSelectedSubject(null); }}
                  onSelect={(s) => subjectTab === "aktivni" ? selectSubject(s) : setSelectedSubject(s)}
                  onEdit={(s) => form.startEdit(s)}
                  onDeactivate={(s) => setConfirmDeactivate(s)}
                  onActivate={(s) => setConfirmActivate(s)}
                  onToggleSelfEnrollment={handleToggleSelfEnrollment}
                  onHover={handleHover}
                  onReorder={handleReorder}
                />
              </div>

              <SubjectDetailPanel
                selectedSubject={selectedSubject}
                subjectTab={subjectTab}
                panelTab={panelTab}
                onPanelTabChange={setPanelTab}
                availableStudents={availableStudents}
                availableTotalCount={availableTotalCount}
                availablePage={availablePage}
                availableTotalPages={availableTotalPages}
                loadingAvailable={loadingAvailable}
                availableFilters={availableFilters}
                enrolledStudents={enrolledStudents}
                enrollLoading={enrollLoading}
                loadingEnrolled={loadingEnrolled}
                enrolledPage={enrolledPage}
                batchEnrollLoading={batchEnrollLoading}
                batchUnenrollLoading={batchUnenrollLoading}
                onAvailableFilterChange={(key, value) => {
                  setAvailableFilters((prev) => ({ ...prev, [key]: value as string }));
                  setAvailablePage(1);
                }}
                onAvailablePageChange={setAvailablePage}
                onEnroll={handleEnroll}
                onEnrollBulk={handleEnrollBulk}
                onEnrolledPageChange={setEnrolledPage}
                onUnenroll={handleUnenroll}
                onBatchUnenroll={handleBatchUnenroll}
                onActivate={(s) => setConfirmActivate(s)}
                onShowToast={showToast}
              />
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}