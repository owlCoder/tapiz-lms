import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { Toast } from "../../components/ui/Toast";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { EmptyState } from "../../components/shared/EmptyState";
import { PageHeader } from "../../components/shared/PageHeader";
import { useToast } from "../../hooks/useToast";
import { subjectService } from "../../services/subjectService";
import { studentService } from "../../services/studentService";
import type { Subject, Student, StudentSubject } from "../../types";
import { SubjectForm } from "../../components/subjects/SubjectForm";
import { EnrollmentPanel } from "../../components/subjects/EnrollmentPanel";
import { SubjectCard } from "../../components/subjects/SubjectCard";
import { AssistantPanel } from "../../components/subjects/AssistantPanel";

// We need to know if the current user owns the selected subject
// The assistant's id comes from the JWT; we read it from localStorage
function getCurrentAssistantId(): number | null {
  try {
    const u = localStorage.getItem("user");
    if (!u) return null;
    return JSON.parse(u).sub ?? null;
  } catch { return null; }
}

type PanelTab = "studenti" | "asistenti";

export default function SubjectsPage() {
  const [subjects, setSubjects]               = useState<Subject[]>([]);
  const [allStudents, setAllStudents]         = useState<Student[]>([]);
  const [loading, setLoading]                 = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<StudentSubject[]>([]);
  const [loadingEnrolled, setLoadingEnrolled] = useState(false);
  const [showCreateForm, setShowCreateForm]   = useState(false);
  const [editingSubject, setEditingSubject]   = useState<Subject | null>(null);
  const [formName, setFormName]               = useState("");
  const [formCode, setFormCode]               = useState("");
  const [formThreshold, setFormThreshold]     = useState(30);
  const [formLoading, setFormLoading]         = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Subject | null>(null);
  const [enrollLoading, setEnrollLoading]     = useState<number | null>(null);
  const [availablePage, setAvailablePage]     = useState(1);
  const [enrolledPage, setEnrolledPage]       = useState(1);
  const [panelTab, setPanelTab]               = useState<PanelTab>("studenti");
  const { toast, showToast }                  = useToast();

  const myId = getCurrentAssistantId();

  useEffect(() => {
    Promise.all([subjectService.getMy(), studentService.getAll()])
      .then(([subRes, stRes]) => { setSubjects(subRes.data); setAllStudents(stRes.data); })
      .finally(() => setLoading(false));
  }, []);

  const loadEnrolled = async (subject: Subject) => {
    setSelectedSubject(subject);
    setPanelTab("studenti");
    setEnrolledPage(1); setAvailablePage(1);
    setLoadingEnrolled(true);
    try {
      const res = await subjectService.getStudents(subject.id);
      setEnrolledStudents(res.data);
    } catch { showToast("Greška pri učitavanju studenata", false); }
    finally { setLoadingEnrolled(false); }
  };

  const handleCreate = async () => {
    if (!formName.trim() || !formCode.trim()) return;
    setFormLoading(true);
    try {
      const res = await subjectService.create(formName, formCode, formThreshold);
      setSubjects((prev) => [...prev, res.data]);
      setShowCreateForm(false); setFormName(""); setFormCode(""); setFormThreshold(30);
      showToast("Predmet kreiran", true);
    } catch (e) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setFormLoading(false); }
  };

  const handleUpdate = async () => {
    if (!editingSubject) return;
    setFormLoading(true);
    try {
      const res = await subjectService.update(editingSubject.id, { name: formName, code: formCode, absenceThreshold: formThreshold });
      setSubjects((prev) => prev.map((s) => s.id === editingSubject.id ? res.data : s));
      if (selectedSubject?.id === editingSubject.id) setSelectedSubject(res.data);
      setEditingSubject(null); setFormName(""); setFormCode(""); setFormThreshold(30);
      showToast("Predmet ažuriran", true);
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setFormLoading(false); }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    try {
      await subjectService.deactivate(confirmDeactivate.id);
      setSubjects((prev) => prev.filter((s) => s.id !== confirmDeactivate.id));
      if (selectedSubject?.id === confirmDeactivate.id) { setSelectedSubject(null); setEnrolledStudents([]); }
      showToast("Predmet deaktiviran", true);
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setConfirmDeactivate(null); }
  };

  const handleEnroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    try {
      await subjectService.enrollStudent(selectedSubject.id, studentId);
      const res = await subjectService.getStudents(selectedSubject.id);
      setEnrolledStudents(res.data);
      showToast("Student upisan", true);
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setEnrollLoading(null); }
  };

  const handleUnenroll = async (studentId: number) => {
    if (!selectedSubject) return;
    setEnrollLoading(studentId);
    try {
      await subjectService.unenrollStudent(selectedSubject.id, studentId);
      setEnrolledStudents((prev) => prev.filter((ss) => ss.student.id !== studentId));
      showToast("Student otpisan", true);
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      showToast(err.response?.data?.message ?? "Greška", false);
    } finally { setEnrollLoading(null); }
  };

  const enrolledIds = new Set(enrolledStudents.map((ss) => ss.student.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id) && s.isActive);

  // Determine ownership: subject.assistant is not returned from /my, but we can check by assistantId stored in JWT
  // The subject's owner check is enforced on the server; here we show the panel optimistically for owner
  // We'll fetch isOwner info from assistants endpoint when panel is opened — but for simplicity
  // we show add-assistant UI only if the subject was in the list (all accessible), and let server enforce
  const isOwner = true; // Server will reject if not owner; optimistic for UI simplicity

  return (
    <Layout>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirmDeactivate && (
        <ConfirmDialog
          title="Deaktiviraj predmet"
          description={<>Predmet <span className="font-medium">{confirmDeactivate.name}</span> biće deaktiviran.</>}
          confirmLabel="Deaktiviraj"
          onConfirm={handleDeactivate}
          onCancel={() => setConfirmDeactivate(null)}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          title="Predmeti"
          subtitle={`${subjects.length} predmeta`}
          action={
            <button
              onClick={() => { setShowCreateForm(true); setEditingSubject(null); setFormName(""); setFormCode(""); setFormThreshold(30); }}
              className="btn-primary px-4 py-2 text-sm"
            >
              + Novi predmet
            </button>
          }
        />

        {(showCreateForm || editingSubject) && (
          <SubjectForm
            mode={editingSubject ? "edit" : "create"}
            name={formName} code={formCode} absenceThreshold={formThreshold} loading={formLoading}
            onNameChange={setFormName} onCodeChange={setFormCode} onThresholdChange={setFormThreshold}
            onSubmit={editingSubject ? handleUpdate : handleCreate}
            onCancel={() => { setShowCreateForm(false); setEditingSubject(null); }}
          />
        )}

        {loading ? (
          <EmptyState loading />
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              {subjects.length === 0 && <EmptyState message="Nemate kreiranih predmeta." />}
              {subjects.map((s) => (
                <SubjectCard
                  key={s.id} subject={s}
                  isSelected={selectedSubject?.id === s.id}
                  onSelect={() => loadEnrolled(s)}
                  onEdit={() => { setEditingSubject(s); setFormName(s.name); setFormCode(s.code); setFormThreshold(s.absenceThreshold); setShowCreateForm(false); }}
                  onDeactivate={() => setConfirmDeactivate(s)}
                />
              ))}
            </div>

            {!selectedSubject ? (
              <EmptyState message="Izaberite predmet da vidite detalje." />
            ) : (
              <div className="space-y-3">
                {/* Panel tab switcher */}
                <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                  {(["studenti", "asistenti"] as PanelTab[]).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setPanelTab(tab)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                        panelTab === tab ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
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
                    onUnenroll={handleUnenroll}
                  />
                ) : (
                  /* Feature 4 — AssistantPanel */
                  <AssistantPanel
                    subjectId={selectedSubject.id}
                    subjectName={selectedSubject.name}
                    isOwner={isOwner}
                    onShowToast={showToast}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
