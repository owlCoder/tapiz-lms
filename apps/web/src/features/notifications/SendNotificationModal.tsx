import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation } from "@tanstack/react-query";
import { useSubjectStudents, useMySubjects } from "../subjects/hooks/useSubjectQueries";
import { notificationService } from "../../services/notificationService";
import { Button } from "../../shared/components/ui/forms/Button";
import { Bell, X, Check, Search, CheckCircle } from "../../shared/components/icons";

interface Props {
  subjectId?: number;
  subjectName?: string;
  onClose: () => void;
}

export function SendNotificationModal({ subjectId: initialSubjectId, subjectName: initialSubjectName, onClose }: Props) {
  const { data: mySubjects = [] } = useMySubjects();
  const activeSubjects = mySubjects.filter(s => s.isActive !== false);

  const [subjectId, setSubjectId] = useState<number | null>(initialSubjectId ?? null);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"all" | "single">("all");
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [sent, setSent] = useState<number | null>(null);

  const resolvedSubject = subjectId ? activeSubjects.find(s => s.id === subjectId) : null;
  const resolvedSubjectName = initialSubjectName ?? resolvedSubject?.name ?? "";
  const resolvedAcademicYear = resolvedSubject?.academicYear ?? "";

  const { data: enrollment = [], isLoading: studentsLoading } = useSubjectStudents(subjectId);

  const filteredStudents = enrollment.filter(ss => {
    const q = search.toLowerCase();
    return (
      ss.student.firstName.toLowerCase().includes(q) ||
      ss.student.lastName.toLowerCase().includes(q) ||
      String(ss.student.indexNumber).includes(q)
    );
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      notificationService.send(
        subjectId!,
        message,
        mode === "single" && selectedStudentId ? selectedStudentId : undefined,
      ),
    onSuccess: res => setSent(res.data.sent),
  });

  const canSend =
    subjectId !== null &&
    message.trim().length > 0 &&
    message.length <= 500 &&
    (mode === "all" || (mode === "single" && selectedStudentId !== null));

  return createPortal(
    <div
      className="fixed inset-0 z-300 flex items-center justify-center px-4"
      style={{ background: "rgba(5,6,8,0.55)", backdropFilter: "blur(8px)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg flex flex-col"
        style={{
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          animation: "var(--animate-scale-in)",
          maxHeight: "calc(100vh - 64px)",
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-9 h-9 shrink-0"
              style={{
                background: "rgba(94,231,255,0.08)",
                border: "1px solid rgba(94,231,255,0.15)",
                color: "var(--color-primary-300)",
              }}
            >
              <Bell size={16} />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                Slanje obaveštenja
              </p>
              {resolvedSubjectName && (
                <p className="text-[11px] mt-0.5 font-mono" style={{ color: "var(--color-txt-4)" }}>
                  {resolvedSubjectName}{resolvedAcademicYear ? ` · ${resolvedAcademicYear}` : ""}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-7 h-7 transition-colors"
            style={{ color: "var(--color-txt-4)" }}
          >
            <X size={15} />
          </button>
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">

          {/* Success state */}
          {sent !== null ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle size={36} style={{ color: "var(--color-good)" }} />
              <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                Obaveštenje poslato
              </p>
              <p className="text-xs" style={{ color: "var(--color-txt-3)" }}>
                Primljeno:{" "}
                <span className="font-mono font-bold" style={{ color: "var(--color-good)" }}>
                  {sent}
                </span>{" "}
                {sent === 1 ? "student" : "studenata"}
              </p>
            </div>
          ) : (
            <>
              {/* Subject picker — only when not pre-selected */}
              {!initialSubjectId && (
                <div className="flex flex-col gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--color-txt-4)" }}>
                    Predmet
                  </p>
                  {activeSubjects.length === 0 ? (
                    <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>Nema aktivnih predmeta.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {activeSubjects.map(s => {
                        const active = subjectId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => { setSubjectId(s.id); setSelectedStudentId(null); setSearch(""); }}
                            className="flex flex-col items-start px-3 py-1.5 text-left transition-colors"
                            style={{
                              background: active ? "rgba(94,231,255,0.08)" : "var(--color-ink-300)",
                              border: `1px solid ${active ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                              color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
                            }}
                          >
                            <span className="text-xs">{s.name}</span>
                            <span
                              className="text-[10px] font-mono mt-0.5"
                              style={{ color: active ? "var(--color-primary-300)" : "var(--color-txt-4)", opacity: 0.8 }}
                            >
                              {s.academicYear}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Recipients — only after subject chosen */}
              {subjectId && (
                <div className="flex flex-col gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--color-txt-4)" }}>
                    Primalac
                  </p>
                  <div className="flex gap-1.5">
                    {(["all", "single"] as const).map(m => {
                      const active = mode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => { setMode(m); setSelectedStudentId(null); setSearch(""); }}
                          className="px-3 py-1.5 text-xs transition-colors"
                          style={{
                            background: active ? "rgba(94,231,255,0.08)" : "var(--color-ink-300)",
                            border: `1px solid ${active ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                            color: active ? "var(--color-primary-300)" : "var(--color-txt-3)",
                          }}
                        >
                          {m === "all" ? "Svi upisani studenti" : "Pojedinačno"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Student picker */}
              {subjectId && mode === "single" && (
                <div className="flex flex-col gap-2">
                  <div
                    className="flex items-center gap-2 px-3 py-2"
                    style={{
                      background: "var(--color-ink-300)",
                      border: "1px solid var(--color-border-hi)",
                    }}
                  >
                    <Search size={13} style={{ color: "var(--color-txt-4)", flexShrink: 0 }} />
                    <input
                      className="flex-1 bg-transparent text-sm outline-none"
                      style={{ color: "var(--color-txt-1)" }}
                      placeholder="Pretraži studente..."
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="flex flex-col gap-px overflow-y-auto" style={{ maxHeight: 168 }}>
                    {studentsLoading ? (
                      <p className="text-xs text-center py-4" style={{ color: "var(--color-txt-4)" }}>
                        Učitavanje...
                      </p>
                    ) : filteredStudents.length === 0 ? (
                      <p className="text-xs text-center py-4" style={{ color: "var(--color-txt-4)" }}>
                        Nema studenata.
                      </p>
                    ) : filteredStudents.map(ss => {
                      const sel = selectedStudentId === ss.student.id;
                      return (
                        <button
                          key={ss.student.id}
                          type="button"
                          onClick={() => setSelectedStudentId(ss.student.id)}
                          className="flex items-center gap-3 px-3 py-2 text-left text-xs transition-colors"
                          style={{
                            background: sel ? "rgba(94,231,255,0.06)" : "var(--color-ink-300)",
                            border: `1px solid ${sel ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                            color: "var(--color-txt-1)",
                          }}
                        >
                          <span
                            className="w-3.5 h-3.5 shrink-0 flex items-center justify-center"
                            style={{
                              background: sel ? "var(--color-primary-300)" : "transparent",
                              border: `1px solid ${sel ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                              borderRadius: "50%",
                            }}
                          >
                            {sel && <Check size={8} style={{ color: "black" }} />}
                          </span>
                          <span className="flex-1">
                            {ss.student.lastName} {ss.student.firstName}
                          </span>
                          <span
                            className="font-mono text-[10px] shrink-0"
                            style={{ color: "var(--color-txt-4)" }}
                          >
                            {ss.student.smer} {ss.student.indexNumber}/{ss.student.enrollmentYear}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Message */}
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: "var(--color-txt-4)" }}>
                  Poruka
                </p>
                <textarea
                  rows={4}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm outline-none resize-none"
                  style={{
                    background: "var(--color-ink-300)",
                    border: `1px solid ${message.length > 500 ? "var(--color-warn)" : "var(--color-border-hi)"}`,
                    color: "var(--color-txt-1)",
                  }}
                  placeholder="Tekst obaveštenja..."
                />
                <p
                  className="text-[10px] text-right"
                  style={{ color: message.length > 500 ? "var(--color-warn)" : "var(--color-txt-4)" }}
                >
                  {message.length} / 500
                </p>
              </div>

              {sendMutation.isError && (
                <p className="text-xs" style={{ color: "var(--color-warn)" }}>
                  Greška pri slanju. Pokušajte ponovo.
                </p>
              )}
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div
          className="flex items-center justify-end gap-2 px-6 py-4 shrink-0"
          style={{ borderTop: "1px solid var(--color-border)" }}
        >
          {sent !== null ? (
            <Button variant="secondary" size="sm" icon={<X size={13} />} onClick={onClose}>
              Zatvori
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                icon={<X size={13} />}
                onClick={onClose}
                disabled={sendMutation.isPending}
              >
                Odustani
              </Button>
              <Button
                size="sm"
                icon={<Bell size={13} />}
                disabled={!canSend}
                loading={sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                Pošalji
              </Button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
