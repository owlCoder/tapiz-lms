// Assistant page managing subjects, student enrollment, and co-assistants.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useMySubjects,
  useStudents,
  useSubjectStudents,
  useInactiveSubjects,
  useActivateSubject,
  useDeactivateSubject,
  useEnrollStudent,
  useUnenrollStudent,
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
import { SubjectCard } from "../../components/subjects/SubjectCard";
import { AssistantPanel } from "../../components/subjects/AssistantPanel";
import { SkeletonSubjectCard, SkeletonPageHeader } from "../../components/ui/feedback/Skeleton";
import { StudentSubject } from "../../models/students/StudentSubject";
import { Subject } from "../../models/subjects/Subject";
import { Book, CheckCircle, Info, Plus, UserCheck, Users, X } from "../../components/icons";
import { ConfirmDialog } from "../../components/ui/modals/ConfirmDialog";
import { Button } from "../../components/ui/forms/Button";

type PanelTab = "studenti" | "asistenti";
type SubjectTab = "aktivni" | "neaktivni";

export default function SubjectsPage() {
  const qc = useQueryClient();
  const { data: subjects = [], isLoading } = useMySubjects();
  const { data: studentsPage } = useStudents(1, 100);
  const allStudents = studentsPage?.data ?? [];
  const { data: inactiveSubjects = [] } = useInactiveSubjects();

  const activateSubject = useActivateSubject();
  const deactivateSubject = useDeactivateSubject();
  const enrollStudent = useEnrollStudent();
  const unenrollStudent = useUnenrollStudent();

  const handleSubjectHover = (subjectId: number) => {
    qc.prefetchQuery({
      queryKey: qk.subjectStudents(subjectId),
      queryFn: () => subjectService.getStudents(subjectId).then((r) => r.data),
      staleTime: 60 * 1000,
    });
  };

  const [subjectTab, setSubjectTab] = useState<SubjectTab>("aktivni");
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Subject | null>(null);
  const [confirmActivate, setConfirmActivate] = useState<Subject | null>(null);
  const [enrollLoading, setEnrollLoading] = useState<number | null>(null);
  const [availablePage, setAvailablePage] = useState(1);
  const [enrolledPage, setEnrolledPage] = useState(1);
  const [panelTab, setPanelTab] = useState<PanelTab>("studenti");
  const { toast, showToast } = useToast();
  const form = useSubjectForm();

  const { data: enrolledStudents = [], isLoading: loadingEnrolled } =
    useSubjectStudents(selectedSubject?.id ?? null);

  const loadEnrolled = (subject: Subject) => {
    setSelectedSubject(subject);
    setPanelTab("studenti");
    setEnrolledPage(1);
    setAvailablePage(1);
  };

  const handleActivate = () => {
    if (!confirmActivate) return;
    activateSubject.mutate(confirmActivate.id, {
      onSuccess: () => {
        if (selectedSubject?.id === confirmActivate.id) setSelectedSubject(null);
        showToast("Predmet aktiviran", true);
        setConfirmActivate(null);
      },
      onError: (e) => {
        const err = e as import("axios").AxiosError<{ message?: string }>;
        showToast(err.response?.data?.message ?? "Greška pri aktivaciji", false);
        setConfirmActivate(null);
      },
    });
  };

  const handleDeactivate = () => {
    if (!confirmDeactivate) return;
    deactivateSubject.mutate(confirmDeactivate.id, {
      onSuccess: () => {
        if (selectedSubject?.id === confirmDeactivate.id) setSelectedSubject(null);
        showToast("Predmet deaktiviran", true);
        setConfirmDeactivate(null);
      },
      onError: (e) => {
        const err = e as import("axios").AxiosError<{ message?: string }>;
        showToast(err.response?.data?.message ?? "Greška", false);
        setConfirmDeactivate(null);
      },
    });
  };

  const handleEnroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    enrollStudent.mutate(
      { subjectId: selectedSubject.id, studentId },
      {
        onSuccess: () => showToast("Student upisan", true),
        onError: (e) => {
          const err = e as import("axios").AxiosError<{ message?: string }>;
          showToast(err.response?.data?.message ?? "Greška", false);
        },
        onSettled: () => setEnrollLoading(null),
      },
    );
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

  const handleUnenroll = (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    unenrollStudent.mutate(
      { subjectId: selectedSubject.id, studentId },
      {
        onSuccess: () => {
          qc.setQueryData<StudentSubject[]>(
            qk.subjectStudents(selectedSubject.id),
            (prev) => prev?.filter((ss) => ss.student.id !== studentId),
          );
          showToast("Student ispisan", true);
        },
        onError: (e) => {
          const err = e as import("axios").AxiosError<{ message?: string }>;
          showToast(err.response?.data?.message ?? "Greška", false);
        },
        onSettled: () => setEnrollLoading(null),
      },
    );
  };

  const enrolledIds = new Set(enrolledStudents.map((ss) => ss.student.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id) && s.isActive);
  const displayedSubjects = subjectTab === "aktivni" ? subjects : inactiveSubjects;

  return (
    <Layout>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirmDeactivate && (
        <ConfirmDialog
          icon={<X className="text-red-800" size={20} />}
          title="Arhiviranje predmeta"
          danger
          description={
            <>
              Predmet <span className="font-medium">{confirmDeactivate.name}</span> biće
              deaktiviran i svi podaci neće biti vidljivi do ponovne aktivacije predmeta.
            </>
          }
          confirmLabel="Potvrdi"
          loading={deactivateSubject.isPending}
          onConfirm={handleDeactivate}
          onCancel={() => setConfirmDeactivate(null)}
        />
      )}
      {confirmActivate && (
        <ConfirmDialog
          icon={<Info className="text-emerald-800" size={20} />}
          title="Aktiviranje predmeta"
          description={
            <>
              Predmet <span className="font-medium">{confirmActivate.name}</span> će biti
              ponovo aktiviran. Potrebno je neko vreme da se predmet i podaci prikažu u sistemu.
            </>
          }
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
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <SkeletonSubjectCard key={i} />
                ))}
              </div>
              <div className="card">
                <div className="h-full flex items-center justify-center py-12" />
              </div>
            </div>
          </>
        ) : (
          <>
            <PageHeader
              title="Predmeti"
              subtitle={`${subjects.length} aktivnih predmeta`}
              icon={<Book size={18} className="text-primary-600 mt-1" />}
              action={
                <Button variant="primary" onClick={form.startCreate} icon={<Plus size={14} />}>
                  Novi predmet
                </Button>
              }
            />

            {(form.showCreateForm || form.editingSubject) && (
              <SubjectForm
                mode={form.editingSubject ? "edit" : "create"}
                name={form.formName}
                code={form.formCode}
                absenceThreshold={form.formThreshold}
                loading={form.formLoading}
                onNameChange={form.setFormName}
                onCodeChange={form.setFormCode}
                onThresholdChange={form.setFormThreshold}
                onSubmit={
                  form.editingSubject
                    ? () =>
                        form.handleUpdate(
                          selectedSubject?.id,
                          (updated, wasSelected) => {
                            qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) =>
                              prev?.map((s) => (s.id === updated.id ? updated : s)),
                            );
                            if (wasSelected) setSelectedSubject(updated);
                            showToast("Predmet ažuriran", true);
                          },
                          (msg) => showToast(msg, false),
                        )
                    : () =>
                        form.handleCreate(
                          (s) => {
                            qc.setQueryData<Subject[]>(qk.subjectsMy(), (prev) => [
                              ...(prev ?? []),
                              s,
                            ]);
                            showToast("Predmet kreiran", true);
                          },
                          (msg) => showToast(msg, false),
                        )
                }
                onCancel={form.cancelForm}
              />
            )}

            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                  {(["aktivni", "neaktivni"] as SubjectTab[]).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => {
                        setSubjectTab(tab);
                        setSelectedSubject(null);
                      }}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                        subjectTab === tab
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            tab === "aktivni" ? "bg-green-400" : "bg-gray-400"
                          }`}
                        />
                        {tab === "aktivni" ? "Aktivni" : "Neaktivni"}
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
                            subjectTab === tab
                              ? "bg-primary-100 text-primary-700"
                              : "bg-gray-200 text-gray-500"
                          }`}
                        >
                          {tab === "aktivni" ? subjects.length : inactiveSubjects.length}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  {displayedSubjects.length === 0 && (
                    <EmptyState
                      message={
                        subjectTab === "aktivni"
                          ? "Nemate aktivnih predmeta."
                          : "Nemate neaktivnih predmeta."
                      }
                    />
                  )}
                  {displayedSubjects.map((s) => (
                    <SubjectCard
                      key={s.id}
                      subject={s}
                      isSelected={selectedSubject?.id === s.id}
                      onSelect={() =>
                        subjectTab === "aktivni" ? loadEnrolled(s) : setSelectedSubject(s)
                      }
                      onEdit={subjectTab === "aktivni" ? () => form.startEdit(s) : undefined}
                      onDeactivate={
                        subjectTab === "aktivni" ? () => setConfirmDeactivate(s) : undefined
                      }
                      onActivate={
                        subjectTab === "neaktivni" ? () => setConfirmActivate(s) : undefined
                      }
                      onMouseEnter={() => handleSubjectHover(s.id)}
                    />
                  ))}
                </div>
              </div>

              {subjectTab === "neaktivni" ? (
                selectedSubject ? (
                  <div className="card flex flex-col items-center justify-center py-12 text-center gap-3">
                    <span className="text-gray-400 text-sm">
                      Predmet <strong>{selectedSubject.name}</strong> je neaktivan.
                    </span>
                    <Button
                      variant="primary"
                      onClick={() => setConfirmActivate(selectedSubject)}
                    >
                      <CheckCircle /> Aktiviranje predmeta
                    </Button>
                  </div>
                ) : (
                  <EmptyState message="Izaberite neaktivni predmet." />
                )
              ) : !selectedSubject ? (
                <EmptyState message="Izaberite predmet da vidite detalje." />
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                    {(["studenti", "asistenti"] as PanelTab[]).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setPanelTab(tab)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all flex items-center gap-1.5 ${
                          panelTab === tab
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        {tab === "studenti" ? <Users size={14} /> : <UserCheck size={14} />}
                        {tab === "studenti" ? "Studenti" : "Asistenti"}
                      </button>
                    ))}
                  </div>
                  {panelTab === "studenti" ? (
                    <EnrollmentPanel
                      availableStudents={availableStudents}
                      enrolledStudents={enrolledStudents}
                      enrollLoading={enrollLoading}
                      loadingEnrolled={loadingEnrolled}
                      availablePage={availablePage}
                      enrolledPage={enrolledPage}
                      subjectName={selectedSubject.name}
                      onAvailablePageChange={setAvailablePage}
                      onEnrolledPageChange={setEnrolledPage}
                      onEnroll={handleEnroll}
                      onEnrollBulk={handleEnrollBulk}
                      onUnenroll={handleUnenroll}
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
