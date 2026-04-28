/**
 * OnboardingWizard — shows automatically on first login for assistants,
 * and can be re-opened at any time via the sidebar "Vodič" button.
 *
 * Usage:
 *   <OnboardingWizard open={open} onClose={() => setOpen(false)} />
 *
 * For auto-show on first visit, mount with:
 *   const [open, setOpen] = useState(() => localStorage.getItem(ONBOARDING_KEY) !== "true");
 */
import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useMySubjects } from "../../hooks/useQueries";
import { subjectService } from "../../services/subjectService";
import { sessionService } from "../../services/sessionService";
import {
  CheckCircle,
  Book,
  Users,
  Calendar,
  QrCode,
  ChevronRight,
  ChevronLeft,
  X,
  Activity,
} from "../icons";

export const ONBOARDING_KEY = "tapiz_onboarding_done";

// ── Step definitions ──────────────────────────────────────────────────────────

const STEPS = [
  {
    id: "welcome" as const,
    title: "Uvod u Tapiz",
    subtitle: "Kratki pregled platforme i osnovnih koraka za početak rada.",
    icon: Activity,
  },
  {
    id: "subject" as const,
    title: "Predmet",
    subtitle: "Predmet je osnova svega. Studenti se upisuju na predmet, a termini se kreiraju u okviru predmeta.",
    icon: Book,
  },
  {
    id: "students" as const,
    title: "Studenti",
    subtitle: "Upravljanje studentima i upisom na predmete.",
    icon: Users,
  },
  {
    id: "session" as const,
    title: "Termini",
    subtitle: "Kreirajte termin kako bi studenti mogli evidentirati prisustvo.",
    icon: Calendar,
  },
  {
    id: "qr" as const,
    title: "QR Kod",
    subtitle: "QR kod se automatski generiše za svaki termin i omogućava brzo skeniranje prisustva.",
    icon: QrCode,
  },
] as const;

// ── Step components ────────────────────────────────────────────────────────────

function WelcomeStep({ onNext }: { onNext: () => void }) {
  const features = [
    { icon: Book,     label: "Predmeti",              desc: "Organizujte nastavu po predmetima" },
    { icon: Users,    label: "Studenti",               desc: "Upravljajte studentima i upisom"  },
    { icon: Calendar, label: "Termini i prisustvo",    desc: "Pratite prisustvo po terminima"   },
    { icon: QrCode,   label: "QR skeniranje",          desc: "Brza evidencija prisustva"        },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-primary-50 border border-primary-100 p-5">
        <p className="text-sm text-primary-800 leading-relaxed">
          Tapiz je platforma za evidenciju i analitiku prisustva studenata.
          Ovaj vodič provodi vas kroz osnovna podešavanja za prvi predmet.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, label, desc }) => (
          <div key={label} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Icon size={14} className="text-primary-600 shrink-0" />
              <p className="text-xs font-semibold text-gray-800">{label}</p>
            </div>
            <p className="text-[10px] text-gray-500 leading-snug">{desc}</p>
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        Počni <ChevronRight size={16} />
      </button>
    </div>
  );
}

interface SubjectStepProps {
  onNext: (subjectId: number, subjectName: string) => void;
  existingSubjectId?: number;
  existingSubjectName?: string;
}

function SubjectStep({ onNext, existingSubjectId, existingSubjectName }: SubjectStepProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [threshold, setThreshold] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    if (!name.trim() || !code.trim()) {
      setError("Unesite naziv i šifru predmeta.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await subjectService.create(name, code, threshold);
      onNext(res.data.id, res.data.name);
    } catch (e: unknown) {
      const ax = e as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Greška pri kreiranju predmeta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {existingSubjectId && existingSubjectName && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
          <CheckCircle size={16} className="text-emerald-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">Predmet već postoji</p>
            <p className="text-xs text-emerald-700 mt-0.5">
              <strong>{existingSubjectName}</strong> — možete nastaviti s njim ili kreirati novi.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Naziv predmeta</label>
          <input
            className="input-field w-full text-sm"
            placeholder="npr. Baze podataka"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Šifra</label>
            <input
              className="input-field w-full text-sm"
              placeholder="npr. BP401"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={20}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Max izostanaka</label>
            <input
              type="number"
              className="input-field w-full text-sm"
              min={1}
              max={50}
              value={threshold}
              onChange={(e) => setThreshold(parseInt(e.target.value) || 30)}
            />
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      <div className="flex flex-col gap-2">
        <button
          onClick={handleCreate}
          disabled={loading}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Kreiranje...
            </>
          ) : (
            <>Kreiraj predmet <ChevronRight size={16} /></>
          )}
        </button>
        {existingSubjectId && existingSubjectName && (
          <button
            onClick={() => onNext(existingSubjectId, existingSubjectName)}
            className="btn-secondary w-full"
          >
            Nastavi sa: {existingSubjectName}
          </button>
        )}
      </div>
    </div>
  );
}

function StudentsStep({ subjectName, onNext }: { subjectName: string; onNext: () => void }) {
  const steps = [
    {
      step: "1",
      text: (
        <>
          Student se registruje na <strong>/register</strong> stranici koristeći broj indeksa, smer i godinu upisa.
        </>
      ),
    },
    {
      step: "2",
      text: (
        <>
          Otvorite <strong>Predmeti → {subjectName} → Upis studenta</strong> i unesite studenta ručno.
        </>
      ),
    },
    {
      step: "3",
      text: (
        <>
          Za pregled i upravljanje svim nalozima koristite <strong>Studenti → Pregled</strong>.
        </>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-100 divide-y divide-gray-100">
        {steps.map(({ step, text }) => (
          <div key={step} className="flex gap-3 p-4">
            <div className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              {step}
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{text}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
          <p className="text-xs font-semibold text-gray-700 mb-0.5">Registracija studenta</p>
          <p className="text-[10px] text-gray-400 font-mono">/register</p>
        </div>
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
          <p className="text-xs font-semibold text-gray-700 mb-0.5">Masovni upis</p>
          <p className="text-[10px] text-gray-400">Predmeti → Upis</p>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full flex items-center justify-center gap-2">
        Razumem, nastavi <ChevronRight size={16} />
      </button>
    </div>
  );
}

interface SessionStepProps {
  subjectId: number;
  subjectName: string;
  onNext: (sessionId: number) => void;
}

function SessionStep({ subjectId, subjectName, onNext }: SessionStepProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await sessionService.generate(subjectId, 1, "Računarske vežbe");
      onNext(res.data.sessionId);
    } catch (e: unknown) {
      const ax = e as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Greška pri kreiranju termina.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-amber-50 border border-amber-100 p-4">
        <p className="text-xs text-amber-800 leading-relaxed">
          Kreiraćemo <strong>Termin #1</strong> za predmet <strong>{subjectName}</strong> sa tipom
          &ldquo;Računarske vežbe&rdquo;. Više termina možete dodati naknadno u meniju{" "}
          <strong>Termini</strong>.
        </p>
      </div>

      <div className="rounded-xl border border-gray-100 divide-y divide-gray-100">
        {[
          { label: "Predmet",       value: subjectName       },
          { label: "Broj termina",  value: "1"               },
          { label: "Tip termina",   value: "Računarske vežbe" },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between items-center px-4 py-3">
            <span className="text-xs text-gray-500">{label}</span>
            <span className="text-xs font-semibold text-gray-800">{value}</span>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      <button
        onClick={handleCreate}
        disabled={loading}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Kreiranje...
          </>
        ) : (
          <>Kreiraj termin <ChevronRight size={16} /></>
        )}
      </button>
    </div>
  );
}

function QrStep({
  onFinish,
  navigate,
}: {
  onFinish: () => void;
  navigate: (path: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5">
        <div className="flex items-center gap-2 mb-3">
          <CheckCircle size={16} className="text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-800">Podešavanje završeno</p>
        </div>
        <p className="text-xs text-emerald-700 leading-relaxed">
          Uspešno ste kreiranji predmet, upoznali se s upisom studenata i kreirali prvi termin.
          QR kod je automatski generisan i dostupan na stranici QR Kod.
        </p>
      </div>

      <div className="rounded-xl border border-gray-100 p-4">
        <p className="text-xs font-semibold text-gray-700 mb-2">Sledeći koraci</p>
        <ul className="space-y-2 text-xs text-gray-600">
          <li className="flex items-start gap-2">
            <QrCode size={13} className="text-primary-500 mt-0.5 shrink-0" />
            Otvorite <strong>QR Kod</strong> i podelite kod sa studentima.
          </li>
          <li className="flex items-start gap-2">
            <Users size={13} className="text-primary-500 mt-0.5 shrink-0" />
            Upisite studente na predmet putem <strong>Predmeti → Upis</strong>.
          </li>
          <li className="flex items-start gap-2">
            <Activity size={13} className="text-primary-500 mt-0.5 shrink-0" />
            Pratite prisustvo u realnom vremenu na <strong>Analitika</strong>.
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => { onFinish(); navigate("/assistant/qr"); }}
          className="btn-primary text-sm"
        >
          Otvori QR Kod
        </button>
        <button onClick={onFinish} className="btn-secondary text-sm">
          Zatvori vodič
        </button>
      </div>
    </div>
  );
}

// ── Progress bar ───────────────────────────────────────────────────────────────

function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i < current
              ? "flex-1 h-1 bg-primary-600"
              : i === current
                ? "flex-1 h-1 bg-primary-300"
                : "w-1.5 h-1.5 bg-gray-200 shrink-0"
          }`}
        />
      ))}
    </div>
  );
}

// ── Step icon strip ────────────────────────────────────────────────────────────

function StepStrip({ current, steps }: { current: number; steps: typeof STEPS }) {
  return (
    <div className="flex items-center gap-0 border-b border-gray-100">
      {steps.map((step, i) => {
        const Icon = step.icon;
        const isActive = i === current;
        const isDone = i < current;
        return (
          <div
            key={step.id}
            className={`flex-1 flex flex-col items-center py-3 text-[10px] font-medium gap-1 transition-colors ${
              isActive
                ? "text-primary-700 border-b-2 border-primary-600"
                : isDone
                  ? "text-primary-400"
                  : "text-gray-300"
            }`}
          >
            <Icon size={14} />
            <span className="hidden sm:block">{step.title}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Main wizard ───────────────────────────────────────────────────────────────

export interface OnboardingWizardProps {
  /** Controls visibility. Pass false to hide without marking as "done". */
  open: boolean;
  onClose: () => void;
}

export function OnboardingWizard({ open, onClose }: OnboardingWizardProps) {
  const navigate = useNavigate();
  const { data: subjects = [] } = useMySubjects();

  const [stepIndex, setStepIndex] = useState(0);
  const [createdSubjectId, setCreatedSubjectId] = useState<number | null>(null);
  const [createdSubjectName, setCreatedSubjectName] = useState<string | null>(null);
  const [, setCreatedSessionId] = useState<number | null>(null);

  const existingSubject = subjects[0];

  const finish = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onClose();
  };

  if (!open) return null;

  const totalSteps = STEPS.length;
  const step = STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const StepIcon = step.icon;

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(5px)" }}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Step strip */}
        <StepStrip current={stepIndex} steps={STEPS} />

        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              <StepIcon size={18} className="text-primary-600" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-primary-500 mb-0.5">
                Korak {stepIndex + 1} od {totalSteps}
              </p>
              <h3 className="text-base font-semibold text-gray-900 leading-tight">{step.title}</h3>
              <p className="text-xs text-gray-500 mt-0.5 leading-snug">{step.subtitle}</p>
            </div>
          </div>
          <button
            onClick={finish}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-lg hover:bg-gray-100 shrink-0"
            title="Zatvori vodič"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-2">
          {step.id === "welcome" && <WelcomeStep onNext={() => setStepIndex(1)} />}

          {step.id === "subject" && (
            <SubjectStep
              existingSubjectId={existingSubject?.id}
              existingSubjectName={existingSubject?.name}
              onNext={(id, name) => {
                setCreatedSubjectId(id);
                setCreatedSubjectName(name);
                setStepIndex(2);
              }}
            />
          )}

          {step.id === "students" && (
            <StudentsStep
              subjectName={createdSubjectName ?? existingSubject?.name ?? "predmet"}
              onNext={() => setStepIndex(3)}
            />
          )}

          {step.id === "session" && (
            <SessionStep
              subjectId={createdSubjectId ?? existingSubject?.id ?? 0}
              subjectName={createdSubjectName ?? existingSubject?.name ?? "predmet"}
              onNext={(sessionId) => {
                setCreatedSessionId(sessionId);
                setStepIndex(4);
              }}
            />
          )}

          {step.id === "qr" && <QrStep onFinish={finish} navigate={navigate} />}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 pt-3 flex items-center justify-between border-t border-gray-50 mt-2">
          <ProgressBar current={stepIndex} total={totalSteps} />
          <div className="flex items-center gap-3 ml-4 shrink-0">
            {!isFirst && !isLast && (
              <button
                onClick={() => setStepIndex((i) => i - 1)}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                <ChevronLeft size={13} /> Nazad
              </button>
            )}
            {isFirst && (
              <button
                onClick={finish}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                Preskoči
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
