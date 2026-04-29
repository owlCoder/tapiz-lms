// Assistant page managing subjects, student enrollment, and co-assistants.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useMySubjects, useSubjectStudents, useInactiveSubjects,
  useActivateSubject, useDeactivateSubject, useEnrollStudent, useUnenrollStudent,
  qk,
} from "../../hooks/useQueries";
import { subjectService } from "../../services/subjectService";
import Layout from "../../components/layout/UILayout";
import { Toast } from "../../components/ui/feedback/Toast";
import { EmptyState } from "../../components/shared/EmptyState";
import { PageHeader } from "../../components/shared/PageHeader";
import { useToast } from "../../hooks/useToast";
import { useSubjectForm } from "../../hooks/useSubjectForm";
import { SubjectForm } from "../../components/subjects/SubjectForm";
import { EnrollmentPanel } from "../../components/subjects/EnrollmentPanel";
import { SubjectListPanel } from "../../components/subjects/SubjectListPanel";
import { AssistantPanel } from "../../components/subjects/AssistantPanel";
import { StudentSubject } from "../../models/students/StudentSubject";
import { Subject } from "../../models/subjects/Subject";
import { Book, CheckCircle, Info, Plus, UserCheck, Users, X } from "../../components/icons";
import { ConfirmDialog } from "../../components/ui/modals/ConfirmDialog";
import { Button } from "../../components/ui/forms/Button";
import { useAvailableStudents } from "../../hooks/subjects/useSubjectQueries";
import { SkeletonSubjectCard } from "../../components/ui/skeleton/CardSkeletons";
import { SkeletonPageHeader } from "../../components/ui/skeleton/PageSkeletons";

type PanelTab = "studenti" | "asistenti";
type SubjectTab = "aktivni" | "neaktivni";

const STUDENTS_PER_PAGE = 10;

export default function SubjectsPage() {
  const qc = useQueryClient();

  // ── data ──────────────────────────────────────────────────────────────────────
  const { data: subjects = [], isLoading } = useMySubjects();
  const { data: inactiveSubjects = [] } = useInactiveSubjects();

  const activateSubject = useActivateSubject();
  const deactivateSubject = useDeactivateSubject();
  const enrollStudent = useEnrollStudent();
  const unenrollStudent = useUnenrollStudent();

  // ── local state ───────────────────────────────────────────────────────────────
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

  // Filters for available students (server-side)
  const [availableFilters, setAvailableFilters] = useState({
    smer: "",
    enrollmentYear: "",
    search: "",
  });

  const { data: enrolledStudents = [], isLoading: loadingEnrolled } =
    useSubjectStudents(selectedSubject?.id ?? null);

  // Server‑side paginated available students
  const {
    data: availablePageResult,
    isLoading: loadingAvailableBase,
    isFetching: fetchingAvailable,
  } = useAvailableStudents(
    selectedSubject?.id ?? null,
    availablePage,
    STUDENTS_PER_PAGE,
    {
      smer: availableFilters.smer || undefined,
      enrollmentYear: availableFilters.enrollmentYear ? Number(availableFilters.enrollmentYear) : undefined,
      search: availableFilters.search || undefined,
    }
  );

  const availableStudents = availablePageResult?.data ?? [];
  const availableTotalCount = availablePageResult?.total ?? 0;
  const availableTotalPages = availablePageResult?.totalPages ?? 1;
  // isLoading is false when keepPreviousData holds stale data; isFetching catches filter changes too
  const loadingAvailable = loadingAvailableBase || fetchingAvailable;

  // Helper to invalidate available students query (forces refetch)
  const invalidateAvailableStudents = () => {
    if (!selectedSubject) return;
    qc.invalidateQueries({
      queryKey: qk.availableStudents(
        selectedSubject.id,
        availablePage,
        STUDENTS_PER_PAGE,
        {
          smer: availableFilters.smer || undefined,
          enrollmentYear: availableFilters.enrollmentYear ? Number(availableFilters.enrollmentYear) : undefined,
          search: availableFilters.search || undefined,
        }
      ),
    });
  };

  // ── prefetch on hover ─────────────────────────────────────────────────────────
  const handleHover = (subjectId: number) => {
    qc.prefetchQuery({
      queryKey: qk.subjectStudents(subjectId),
      queryFn: () => subjectService.getStudents(subjectId).then((r) => r.data),
      staleTime: 60_000,
    });
  };

  // ── actions ───────────────────────────────────────────────────────────────────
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
    enrollStudent.mutate(
      { subjectId: selectedSubject.id, studentId },
      {
        onSuccess: () => {
          showToast("Student upisan", true);
          invalidateAvailableStudents();
        },
        onError: (e) => showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška", false),
        onSettled: () => setEnrollLoading(null),
      }
    );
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
    } finally {
      setBatchEnrollLoading(false);
    }
  };

  const handleUnenroll = (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    unenrollStudent.mutate(
      { subjectId: selectedSubject.id, studentId },
      {
        onSuccess: () => {
          qc.setQueryData<StudentSubject[]>(
            qk.subjectStudents(selectedSubject.id),
            (prev) => prev?.filter((ss) => ss.student.id !== studentId)
          );
          invalidateAvailableStudents();
          showToast("Student ispisan", true);
        },
        onError: (e) => showToast((e as import("axios").AxiosError<{ message?: string }>).response?.data?.message ?? "Greška", false),
        onSettled: () => setEnrollLoading(null),
      }
    );
  };

  const handleBatchUnenroll = async (studentIds: number[]) => {
    if (!selectedSubject) return;
    setBatchUnenrollLoading(true);
    try {
      // Since no bulk unenroll endpoint, we execute sequentially
      for (const studentId of studentIds) {
        await new Promise((resolve, reject) => {
          unenrollStudent.mutate(
            { subjectId: selectedSubject.id, studentId },
            { onSuccess: resolve, onError: reject }
          );
        });
      }
      invalidateAvailableStudents();
      showToast(`Uspešno ispisano ${studentIds.length} studenata`, true);
    } catch {
      showToast("Greška pri grupnom ispisu", false);
    } finally {
      setBatchUnenrollLoading(false);
    }
  };

  const selectSubject = (s: Subject) => {
    setSelectedSubject(s);
    setPanelTab("studenti");
    setEnrolledPage(1);
    setAvailablePage(1);
    setAvailableFilters({ smer: "", enrollmentYear: "", search: "" });
  };

  // ── render ────────────────────────────────────────────────────────────────────
  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      {confirmDeactivate && (
        <ConfirmDialog
          icon={<X className="text-red-800" size={20} />}
          title="Arhiviranje predmeta" danger
          description={<>Predmet <span className="font-medium">{confirmDeactivate.name}</span> biće deaktiviran.</>}
          confirmLabel="Potvrdi"
          loading={deactivateSubject.isPending}
          onConfirm={handleDeactivate}
          onCancel={() => setConfirmDeactivate(null)}
        />
      )}
      {confirmActivate && (
        <ConfirmDialog
          icon={<Info className="text-primary-600" size={20} />}
          title="Aktiviranje predmeta"
          description={<>Predmet <span className="font-medium">{confirmActivate.name}</span> će biti ponovo aktiviran.</>}
          confirmLabel="Aktiviranje"
          loading={activateSubject.isPending}
          onConfirm={handleActivate}
          onCancel={() => setConfirmActivate(null)}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isLoading ? (
          <>
            <SkeletonPageHeader />
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-2">{[0, 1, 2].map((i) => <SkeletonSubjectCard key={i} />)}</div>
              <div className="card"><div className="h-full flex items-center justify-center py-12" /></div>
            </div>
          </>
        ) : (
          <>
            <PageHeader
              title="Predmeti"
              subtitle={`${subjects.length} aktivnih predmeta`}
              icon={<Book size={18} className="text-primary-600 mt-1" />}
              action={<Button variant="primary" onClick={form.startCreate} icon={<Plus size={14} />}>Novi predmet</Button>}
            />

            {(form.showCreateForm || form.editingSubject) && (
              <SubjectForm
                mode={form.editingSubject ? "edit" : "create"}
                name={form.formName} code={form.formCode} absenceThreshold={form.formThreshold}
                loading={form.formLoading}
                onNameChange={form.setFormName} onCodeChange={form.setFormCode} onThresholdChange={form.setFormThreshold}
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
            )}

            <div className="grid md:grid-cols-2 gap-5">
              {/* Left: subject list */}
              <SubjectListPanel
                subjects={subjects}
                inactiveSubjects={inactiveSubjects}
                tab={subjectTab}
                selectedSubjectId={selectedSubject?.id ?? null}
                onTabChange={(t) => { setSubjectTab(t); setSelectedSubject(null); }}
                onSelect={(s) => subjectTab === "aktivni" ? selectSubject(s) : setSelectedSubject(s)}
                onEdit={(s) => form.startEdit(s)}
                onDeactivate={(s) => setConfirmDeactivate(s)}
                onActivate={(s) => setConfirmActivate(s)}
                onHover={handleHover}
              />

              {/* Right: detail panel */}
              {subjectTab === "neaktivni" ? (
                selectedSubject ? (
                  <div className="card flex flex-col items-center justify-center py-12 text-center gap-3">
                    <span className="text-gray-400 text-sm">Predmet <strong>{selectedSubject.name}</strong> je neaktivan.</span>
                    <Button variant="primary" onClick={() => setConfirmActivate(selectedSubject)}>
                      <CheckCircle /> Aktiviranje predmeta
                    </Button>
                  </div>
                ) : <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Izaberite neaktivan predmet za više detalja" />
              ) : !selectedSubject ? (
                <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Izaberite predmet za više detalja" />
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                    {(["studenti", "asistenti"] as PanelTab[]).map((t) => (
                      <button key={t} onClick={() => setPanelTab(t)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all flex items-center gap-1.5 ${panelTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                          }`}>
                        {t === "studenti" ? <Users size={14} /> : <UserCheck size={14} />}
                        {t === "studenti" ? "Studenti" : "Asistenti"}
                      </button>
                    ))}
                  </div>
                  {panelTab === "studenti" ? (
                    <EnrollmentPanel
                      // Available side (server-paginated)
                      availableStudents={availableStudents}
                      availableTotalCount={availableTotalCount}
                      availablePage={availablePage}
                      availableTotalPages={availableTotalPages}
                      loadingAvailable={loadingAvailable}
                      availableFilters={availableFilters}
                      onAvailableFilterChange={(key: string, value: unknown) => {
                        setAvailableFilters((prev) => ({ ...prev, [key]: value as string | number }));
                        setAvailablePage(1);
                      }}
                      onAvailablePageChange={setAvailablePage}
                      onEnroll={handleEnroll}
                      onEnrollBulk={handleEnrollBulk}
                      batchEnrollLoading={batchEnrollLoading}
                      // Enrolled side (client‑side paginated)
                      enrolledStudents={enrolledStudents}
                      enrollLoading={enrollLoading}
                      loadingEnrolled={loadingEnrolled}
                      enrolledPage={enrolledPage}
                      onEnrolledPageChange={setEnrolledPage}
                      onUnenroll={handleUnenroll}
                      batchUnenrollLoading={batchUnenrollLoading}
                      onBatchUnenroll={handleBatchUnenroll}
                    />
                  ) : (
                    <AssistantPanel
                      subjectId={selectedSubject.id}
                      subjectName={selectedSubject.name}
                      isOwner={true}
                      onShowToast={showToast}
                    />
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}