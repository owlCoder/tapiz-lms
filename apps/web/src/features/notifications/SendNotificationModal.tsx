import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useSubjectStudents } from "../subjects/hooks/useSubjectQueries";
import { notificationService } from "../../services/notificationService";
import { Button } from "../../shared/components/ui/forms/Button";
import * as Icon from "../../shared/components/icons";

interface Props {
  subjectId: number;
  subjectName: string;
  onClose: () => void;
}

export function SendNotificationModal({ subjectId, subjectName, onClose }: Props) {
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"all" | "single">("all");
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [sent, setSent] = useState<number | null>(null);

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
    mutationFn: () => notificationService.send(
      subjectId,
      message,
      mode === "single" && selectedStudentId ? selectedStudentId : undefined,
    ),
    onSuccess: (res) => setSent(res.data.sent),
  });

  const canSend =
    message.trim().length > 0 &&
    (mode === "all" || (mode === "single" && selectedStudentId !== null));

  if (sent !== null) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.6)" }}
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm p-6 space-y-4 text-center"
          style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)", borderTop: "2px solid var(--color-good)" }}
          onClick={e => e.stopPropagation()}
        >
          <Icon.CheckCircle size={32} style={{ color: "var(--color-good)", margin: "0 auto" }} />
          <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            Obaveštenje poslato
          </p>
          <p className="text-xs" style={{ color: "var(--color-txt-3)" }}>
            Primljeno: <span className="font-mono font-bold" style={{ color: "var(--color-good)" }}>{sent}</span> {sent === 1 ? "student" : "studenata"}
          </p>
          <Button variant="secondary" onClick={onClose}>Zatvori</Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg space-y-4"
        style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border-hi)" }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3"
          style={{ borderBottom: "1px solid var(--color-border-hi)" }}
        >
          <div className="flex items-center gap-2">
            <Icon.Megaphone size={16} style={{ color: "var(--color-primary-300)" }} />
            <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              Pošalji obaveštenje
            </span>
          </div>
          <button onClick={onClose} style={{ color: "var(--color-txt-4)" }}>
            <Icon.X size={16} />
          </button>
        </div>

        <div className="px-5 pb-5 space-y-4">
          {/* Subject label */}
          <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>
            Predmet: <span style={{ color: "var(--color-txt-2)" }}>{subjectName}</span>
          </p>

          {/* Recipients toggle */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--color-txt-3)" }}>
              Primalac
            </label>
            <div className="flex gap-2">
              {(["all", "single"] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMode(m); setSelectedStudentId(null); setSearch(""); }}
                  className="px-3 py-1.5 text-xs"
                  style={{
                    background: mode === m ? "rgba(94,231,255,0.1)" : "var(--color-ink-400)",
                    border: `1px solid ${mode === m ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                    color: mode === m ? "var(--color-primary-300)" : "var(--color-txt-3)",
                  }}
                >
                  {m === "all" ? "Svi upisani studenti" : "Pojedinačno"}
                </button>
              ))}
            </div>
          </div>

          {/* Student picker (single mode) */}
          {mode === "single" && (
            <div>
              <div
                className="flex items-center gap-2 px-3 py-2 mb-2"
                style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}
              >
                <Icon.Search size={13} style={{ color: "var(--color-txt-4)", flexShrink: 0 }} />
                <input
                  className="flex-1 bg-transparent text-sm outline-none"
                  style={{ color: "var(--color-txt-1)" }}
                  placeholder="Pretraži studente..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <div
                className="space-y-1 overflow-y-auto"
                style={{ maxHeight: 180 }}
              >
                {studentsLoading ? (
                  <p className="text-xs text-center py-3" style={{ color: "var(--color-txt-4)" }}>Učitavanje...</p>
                ) : filteredStudents.length === 0 ? (
                  <p className="text-xs text-center py-3" style={{ color: "var(--color-txt-4)" }}>Nema studenata.</p>
                ) : filteredStudents.map(ss => (
                  <button
                    key={ss.student.id}
                    type="button"
                    onClick={() => setSelectedStudentId(ss.student.id)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-left text-xs"
                    style={{
                      background: selectedStudentId === ss.student.id ? "rgba(94,231,255,0.1)" : "var(--color-ink-300)",
                      border: `1px solid ${selectedStudentId === ss.student.id ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                      color: "var(--color-txt-1)",
                    }}
                  >
                    <span
                      className="w-4 h-4 shrink-0 flex items-center justify-center"
                      style={{
                        background: selectedStudentId === ss.student.id ? "var(--color-primary-300)" : "transparent",
                        border: `1px solid ${selectedStudentId === ss.student.id ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                        borderRadius: "50%",
                      }}
                    >
                      {selectedStudentId === ss.student.id && <Icon.Check size={9} style={{ color: "black" }} />}
                    </span>
                    <span className="flex-1">{ss.student.lastName} {ss.student.firstName}</span>
                    <span className="font-mono text-[10px]" style={{ color: "var(--color-txt-4)" }}>
                      {ss.student.smer} {ss.student.indexNumber}/{ss.student.enrollmentYear}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: "var(--color-txt-3)" }}>
              Poruka
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="w-full px-3 py-2 text-sm outline-none resize-none"
              style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" }}
              placeholder="Unesite tekst obaveštenja..."
            />
            <p className="text-[10px] mt-1" style={{ color: "var(--color-txt-4)" }}>
              {message.length} / 500 znakova
            </p>
          </div>

          {sendMutation.isError && (
            <p className="text-xs" style={{ color: "var(--color-warn)" }}>
              Greška pri slanju. Pokušajte ponovo.
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1" style={{ borderTop: "1px solid var(--color-border)" }}>
            <Button
              icon={<Icon.Megaphone size={13} />}
              disabled={!canSend || message.length > 500}
              loading={sendMutation.isPending}
              onClick={() => sendMutation.mutate()}
            >
              Pošalji
            </Button>
            <Button variant="ghost" icon={<Icon.X size={13} />} onClick={onClose} disabled={sendMutation.isPending}>
              Odustani
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
