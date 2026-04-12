import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useMySubjects, useStudents, useSubjectStudents, qk } from "../../hooks/useQueries";
import Layout from "../../components/Layout";
import { Toast } from "../../components/ui/Toast";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { EmptyState } from "../../components/shared/EmptyState";
import { PageHeader } from "../../components/shared/PageHeader";
import { useToast } from "../../hooks/useToast";
import { useSubjectForm } from "../../hooks/useSubjectForm";
import { subjectService } from "../../services/subjectService";
import { SubjectForm } from "../../components/subjects/SubjectForm";
import { EnrollmentPanel } from "../../components/subjects/EnrollmentPanel";
import { SubjectCard } from "../../components/subjects/SubjectCard";
import { AssistantPanel } from "../../components/subjects/AssistantPanel";
import { BackupPanel } from "../../components/subjects/backup/BackupPanel";
import { Button } from "../../components/ui/Button";
import * as Icon from "../../components/icons";
import { SkeletonSubjectCard, SkeletonPageHeader } from "../../components/ui/Skeleton";
import { StudentSubject } from "../../models/students/StudentSubject";
import { Subject } from "../../models/subjects/Subject";

type PanelTab = "studenti" | "asistenti" | "backup";

export default function SubjectsPage() {
  const qc = useQueryClient();
  const { data: subjects = [], isLoading } = useMySubjects();
  const { data: allStudents = [] } = useStudents();

  // Prefetch enrolled students when hovering a subject card —
  // by the time the user clicks, the data is already in cache
  const handleSubjectHover = (subjectId: number) => {
    qc.prefetchQuery({
      queryKey: qk.subjectStudents(subjectId),
      queryFn: () => subjectService.getStudents(subjectId).then((r) => r.data),
      staleTime: 60 * 1000,
    });
  };

  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Subject | null>(null);
  const [enrollLoading, setEnrollLoading]     = useState<number | null>(null);
  const [availablePage, setAvailablePage]     = useState(1);
  const [enrolledPage, setEnrolledPage]       = useState(1);
  const [panelTab, setPanelTab]               = useState<PanelTab>("studenti");
  const { toast, showToast }                  = useToast();
  const form = useSubjectForm();

  const { data: enrolledStudents = [], isLoading: loadingEnrolled } =
    useSubjectStudents(selectedSubject?.id ?? null);

  const loadEnrolled = (subject: Subject) => {
    setSelectedSubject(subject);
    setPanelTab("studenti");
    setEnrolledPage(1);
    setAvailablePage(1);
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    try {
      await subjectService.deactivate(confirmDeactivate.id);
      qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) =>
        prev?.filter((s) => s.id !== confirmDeactivate.id),
      );
      if (selectedSubject?.id === confirmDeactivate.id) setSelectedSubject(null);
      showToast("Predmet deaktiviran", true);
    } catch (e) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setConfirmDeactivate(null); }
  };

  const handleEnroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    try {
      await subjectService.enrollStudent(selectedSubject.id, studentId);
      qc.invalidateQueries({ queryKey: qk.subjectStudents(selectedSubject.id) });
      showToast("Student upisan", true);
    } catch (e) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setEnrollLoading(null); }
  };

  const handleEnrollBulk = async (studentIds: number[]) => {
    if (!selectedSubject) return;
    try {
      const res = await subjectService.enrollStudentBulk(selectedSubject.id, studentIds);
      qc.invalidateQueries({ queryKey: qk.subjectStudents(selectedSubject.id) });
      showToast(res.data.message, true);
    } catch (e) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška pri grupnom upisu", false);
    }
  };

  const handleUnenroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    try {
      await subjectService.unenrollStudent(selectedSubject.id, studentId);
      qc.setQueryData<StudentSubject[]>(
        qk.subjectStudents(selectedSubject.id),
        (prev) => prev?.filter((ss) => ss.student.id !== studentId),
      );
      showToast("Student ispisan", true);
    } catch (e) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setEnrollLoading(null); }
  };

  const enrolledIds = new Set(enrolledStudents.map((ss) => ss.student.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id) && s.isActive);

  return (
    <Layout>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirmDeactivate && (
        <ConfirmDialog
          title="Deaktiviraj predmet"
          description={<>Predmet <span className="font-medium">{confirmDeactivate.name}</span> biće deaktiviran.</>}
          confirmLabel="Deaktiviraj" onConfirm={handleDeactivate} onCancel={() => setConfirmDeactivate(null)}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isLoading ? (
          <>
            <SkeletonPageHeader />
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-2">
                {[0, 1, 2].map(i => <SkeletonSubjectCard key={i} />)}
              </div>
              <div className="card">
                <div className="h-full flex items-center justify-center py-12" />
              </div>
            </div>
          </>
        ) : (
          <>
        <PageHeader title="Predmeti" subtitle={`${subjects.length} predmeta`}
          icon={<Icon.Book size={18} className="text-primary-600 mt-1" />}
          action={<Button variant="primary" onClick={form.startCreate} icon={<Icon.Plus size={14} />}>Novi predmet</Button>}
        />

        {(form.showCreateForm || form.editingSubject) && (
          <SubjectForm
            mode={form.editingSubject ? "edit" : "create"}
            name={form.formName} code={form.formCode} absenceThreshold={form.formThreshold} loading={form.formLoading}
            onNameChange={form.setFormName} onCodeChange={form.setFormCode} onThresholdChange={form.setFormThreshold}
            onSubmit={form.editingSubject
              ? () => form.handleUpdate(selectedSubject?.id, (updated, wasSelected) => {
                  qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) =>
                    prev?.map((s) => (s.id === updated.id ? updated : s)),
                  );
                  if (wasSelected) setSelectedSubject(updated);
                  showToast("Predmet ažuriran", true);
                }, msg => showToast(msg, false))
              : () => form.handleCreate((s) => {
                  qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => [...(prev ?? []), s]);
                  showToast("Predmet kreiran", true);
                }, msg => showToast(msg, false))
            }
            onCancel={form.cancelForm}
          />
        )}
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              {subjects.length === 0 && <EmptyState message="Nemate kreiranih predmeta." />}
              {subjects.map(s => (
                <SubjectCard key={s.id} subject={s} isSelected={selectedSubject?.id === s.id}
                  onSelect={() => loadEnrolled(s)}
                  onEdit={() => form.startEdit(s)}
                  onDeactivate={() => setConfirmDeactivate(s)}
                  onMouseEnter={() => handleSubjectHover(s.id)}
                />
              ))}
            </div>

            {!selectedSubject ? (
              <EmptyState message="Izaberite predmet da vidite detalje." />
            ) : (
                    <div className="space-y-3">
                      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                        {(["studenti", "asistenti", "backup"] as PanelTab[]).map(tab => (
                          <button
                            key={tab}
                            onClick={() => setPanelTab(tab)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all flex items-center gap-1.5 ${panelTab === tab
                                ? "bg-white text-gray-900 shadow-sm"
                                : "text-gray-500 hover:text-gray-700"
                              }`}
                          >
                            {tab === "studenti" ? (
                              <Icon.Users size={14} />
                            ) : tab === "asistenti" ? (
                              <Icon.UserCheck size={14} />
                            ) : (
                              <Icon.Database size={14} />
                            )}
                            {tab === "studenti" ? "Studenti" : tab === "asistenti" ? "Asistenti" : "Rezervna Kopija"}
                          </button>
                        ))}
                      </div>
                {panelTab === "studenti" ? (
                  <EnrollmentPanel
                    availableStudents={availableStudents} enrolledStudents={enrolledStudents}
                    enrollLoading={enrollLoading} loadingEnrolled={loadingEnrolled}
                    availablePage={availablePage} enrolledPage={enrolledPage}
                    subjectName={selectedSubject.name}
                    onAvailablePageChange={setAvailablePage} onEnrolledPageChange={setEnrolledPage}
                    onEnroll={handleEnroll} onEnrollBulk={handleEnrollBulk} onUnenroll={handleUnenroll}
                  />
                ) : panelTab === "asistenti" ? (
                  <AssistantPanel subjectId={selectedSubject.id} subjectName={selectedSubject.name} isOwner={true} onShowToast={showToast} />
                ) : (
                  <BackupPanel subjectId={selectedSubject.id} subjectName={selectedSubject.name} onShowToast={showToast} />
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
