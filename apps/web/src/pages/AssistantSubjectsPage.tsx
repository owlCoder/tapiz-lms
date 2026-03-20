import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { Toast } from "../components/ui/Toast";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../hooks/useToast";
import { subjectService } from "../services/subjectService";
import { studentService } from "../services/studentService";
import {
  EditIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  UserPlusIcon,
  UserMinusIcon,
  ArrowRightIcon,
} from "../components/icons";
import type { Subject, Student, StudentSubject } from "../types";
import { CheckCircleIcon } from "../components/icons/AuthIcons";
import { Icons } from "../components/icons/LayoutIcons";

const STUDENTS_PER_PAGE = 10;

export default function AssistantSubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<StudentSubject[]>([]);
  const [loadingEnrolled, setLoadingEnrolled] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [formName, setFormName] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Subject | null>(null);
  const [enrollLoading, setEnrollLoading] = useState<number | null>(null);

  // Paginacija za dostupne studente (leva lista — za upis)
  const [availablePage, setAvailablePage] = useState(1);
  // Paginacija za upisane studente (desna lista)
  const [enrolledPage, setEnrolledPage] = useState(1);

  const { toast, showToast } = useToast();

  useEffect(() => {
    Promise.all([
      subjectService.getMy(),
      studentService.getAll(),
    ]).then(([subRes, stRes]) => {
      setSubjects(subRes.data);
      setAllStudents(stRes.data);
    }).finally(() => setLoading(false));
  }, []);

  const loadEnrolled = async (subject: Subject) => {
    setSelectedSubject(subject);
    setEnrolledPage(1);
    setAvailablePage(1);
    setLoadingEnrolled(true);
    try {
      const res = await subjectService.getStudents(subject.id);
      setEnrolledStudents(res.data);
    } catch {
      showToast("Greška pri učitavanju studenata", false);
    } finally {
      setLoadingEnrolled(false);
    }
  };

  const handleCreate = async () => {
    if (!formName.trim() || !formCode.trim()) return;
    setFormLoading(true);
    try {
      const res = await subjectService.create(formName, formCode);
      setSubjects((prev) => [...prev, res.data]);
      setShowCreateForm(false);
      setFormName(""); setFormCode("");
      showToast("Predmet kreiran", true);
    } catch (e: unknown) {
      const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška", false);
    } finally { setFormLoading(false); }
  };

  const handleUpdate = async () => {
    if (!editingSubject) return;
    setFormLoading(true);
    try {
      const res = await subjectService.update(editingSubject.id, { name: formName, code: formCode });
      setSubjects((prev) => prev.map((s) => s.id === editingSubject.id ? res.data : s));
      if (selectedSubject?.id === editingSubject.id) setSelectedSubject(res.data);
      setEditingSubject(null);
      setFormName(""); setFormCode("");
      showToast("Predmet ažuriran", true);
    } catch (e: unknown) {
      const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška", false);
    } finally { setFormLoading(false); }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    try {
      await subjectService.deactivate(confirmDeactivate.id);
      setSubjects((prev) => prev.filter((s) => s.id !== confirmDeactivate.id));
      if (selectedSubject?.id === confirmDeactivate.id) {
        setSelectedSubject(null);
        setEnrolledStudents([]);
      }
      showToast("Predmet deaktiviran", true);
    } catch (e: unknown) {
      const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška", false);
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
      const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška", false);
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
      const axiosErr = e as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška", false);
    } finally { setEnrollLoading(null); }
  };

  // ── Computed lists ─────────────────────────────────────────────────────────
  const enrolledIds = new Set(enrolledStudents.map((ss) => ss.student.id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id) && s.isActive);

  const availableTotalPages = Math.max(1, Math.ceil(availableStudents.length / STUDENTS_PER_PAGE));
  const availablePageStudents = availableStudents.slice(
    (availablePage - 1) * STUDENTS_PER_PAGE,
    availablePage * STUDENTS_PER_PAGE,
  );

  const enrolledTotalPages = Math.max(1, Math.ceil(enrolledStudents.length / STUDENTS_PER_PAGE));
  const enrolledPageStudents = enrolledStudents.slice(
    (enrolledPage - 1) * STUDENTS_PER_PAGE,
    enrolledPage * STUDENTS_PER_PAGE,
  );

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
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Predmeti</h2>
            <p className="text-sm text-gray-400">{subjects.length} predmeta</p>
          </div>
          <button
            onClick={() => { setShowCreateForm(true); setEditingSubject(null); setFormName(""); setFormCode(""); }}
            className="btn-primary px-4 py-2 text-sm"
          >
            + Novi predmet
          </button>
        </div>

        {/* Create / Edit form */}
        {(showCreateForm || editingSubject) && (
          <div className="card border-2 border-primary-200">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              {editingSubject ? "Izmeni predmet" : "Novi predmet"}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Naziv predmeta</label>
                <input className="input-field" placeholder="npr. Osnove programiranja"
                  value={formName} onChange={(e) => setFormName(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Šifra predmeta</label>
                <input className="input-field" placeholder="npr. ODP"
                  value={formCode} onChange={(e) => setFormCode(e.target.value.toUpperCase())} />
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={editingSubject ? handleUpdate : handleCreate}
                disabled={formLoading || !formName.trim() || !formCode.trim()}
                className="btn-primary py-2 px-4 text-sm">
                <CheckCircleIcon />&nbsp;&nbsp;
                {formLoading ? <Spinner size={14} /> : editingSubject ? "Sačuvaj" : "Kreiraj"}
              </button>
              <button onClick={() => { setShowCreateForm(false); setEditingSubject(null); }}
                className="btn-secondary py-2 px-4 text-sm">{Icons.cancel}&nbsp; Odustani</button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center text-gray-400 py-12"><Spinner className="mx-auto mb-2" />Učitavanje...</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {/* Subjects list */}
            <div className="space-y-2">
              {subjects.length === 0 && (
                <div className="text-center text-gray-400 py-10 card">Nemate kreiranih predmeta.</div>
              )}
              {subjects.map((s) => (
                <div
                  key={s.id}
                  onClick={() => loadEnrolled(s)}
                  className={`card cursor-pointer transition-all hover:border-primary-300 hover:shadow-md ${
                    selectedSubject?.id === s.id ? "border-2 border-primary-500" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded font-semibold">
                        {s.code}
                      </span>
                      <span className="font-medium text-gray-900">{s.name}</span>
                    </div>
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => { setEditingSubject(s); setFormName(s.name); setFormCode(s.code); setShowCreateForm(false); }}
                        className="p-1.5 rounded-lg hover:bg-primary-50 text-gray-400 hover:text-primary-700 transition-colors"
                        title="Izmeni"
                      >
                        <EditIcon />
                      </button>
                      <button
                        onClick={() => setConfirmDeactivate(s)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                        title="Deaktiviraj"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Students panel */}
            <div className="space-y-4">
              {!selectedSubject ? (
                <div className="card text-center text-gray-400 py-8 text-sm">
                  Izaberite predmet da vidite upisane studente
                </div>
              ) : (
                <>
                  {/* Available students — upis */}
                  <div className="card">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-gray-800">
                        Dostupni studenti
                        <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                          {availableStudents.length}
                        </span>
                      </h3>
                    </div>

                    {loadingEnrolled ? (
                      <div className="text-center py-6"><Spinner className="mx-auto" /></div>
                    ) : availableStudents.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-4">
                        Svi aktivni studenti su već upisani.
                      </p>
                    ) : (
                      <>
                        <div className="divide-y divide-gray-50">
                          {availablePageStudents.map((s) => (
                            <div key={s.id} className="flex items-center justify-between py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-xs text-gray-400 shrink-0 w-16">
                                  {s.indexNumber}
                                </span>
                                <span className="text-sm text-gray-900 truncate">
                                  {s.lastName} {s.firstName}
                                </span>
                              </div>
                              <button
                                onClick={() => handleEnroll(s.id)}
                                disabled={enrollLoading === s.id}
                                className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                                title="Upiši studenta"
                              >
                                {enrollLoading === s.id ? <Spinner size={12} /> : <UserPlusIcon />}
                                <span>Upiši</span>
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Pagination — dostupni */}
                        {availableTotalPages > 1 && (
                          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                            <button
                              onClick={() => setAvailablePage((p) => Math.max(1, p - 1))}
                              disabled={availablePage === 1}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors"
                            >
                              <ChevronLeftIcon />
                            </button>
                            <span className="text-xs text-gray-500">
                              Strana {availablePage} / {availableTotalPages}
                            </span>
                            <button
                              onClick={() => setAvailablePage((p) => Math.min(availableTotalPages, p + 1))}
                              disabled={availablePage >= availableTotalPages}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors"
                            >
                              <ChevronRightIcon />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Enrolled students — otpis */}
                  <div className="card">
                    <h3 className="text-sm font-semibold text-gray-800 mb-3">
                      Upisani — <span className="text-primary-700">{selectedSubject.name}</span>
                      <span className="ml-2 text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                        {enrolledStudents.length}
                      </span>
                    </h3>

                    {loadingEnrolled ? (
                      <div className="text-center py-6"><Spinner className="mx-auto" /></div>
                    ) : enrolledStudents.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-4">Nema upisanih studenata.</p>
                    ) : (
                      <>
                        <div className="divide-y divide-gray-50">
                          {enrolledPageStudents.map((ss) => (
                            <div key={ss.id} className="flex items-center justify-between py-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-xs text-gray-400 shrink-0 w-16">
                                  {ss.student.indexNumber}
                                </span>
                                <span className="text-sm font-medium text-gray-900 truncate">
                                  {ss.student.lastName} {ss.student.firstName}
                                </span>
                              </div>
                              <button
                                onClick={() => handleUnenroll(ss.student.id)}
                                disabled={enrollLoading === ss.student.id}
                                className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                                title="Otpiši studenta"
                              >
                                {enrollLoading === ss.student.id ? <Spinner size={12} /> : <UserMinusIcon />}
                                <span>Otpiši</span>
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* Pagination — upisani */}
                        {enrolledTotalPages > 1 && (
                          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                            <button
                              onClick={() => setEnrolledPage((p) => Math.max(1, p - 1))}
                              disabled={enrolledPage === 1}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors"
                            >
                              <ChevronLeftIcon />
                            </button>
                            <span className="text-xs text-gray-500">
                              Strana {enrolledPage} / {enrolledTotalPages}
                            </span>
                            <button
                              onClick={() => setEnrolledPage((p) => Math.min(enrolledTotalPages, p + 1))}
                              disabled={enrolledPage >= enrolledTotalPages}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors"
                            >
                              <ChevronRightIcon />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
