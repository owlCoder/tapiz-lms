// Onboarding wizard za nove asistente — vodi kroz: predmet → studenti → sesija → QR.
import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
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
} from "../icons";

const ONBOARDING_KEY = "tapiz_onboarding_done";

// Steps definition
const STEPS = [
  {
    id: "welcome",
    title: "Dobrodošli u Tapiz!",
    subtitle: "Vodičem ćemo vas provesti kroz osnovna podešavanja u 4 koraka.",
    icon: <CheckCircle size={28} className="text-primary-600" />,
  },
  {
    id: "subject",
    title: "Kreirajte predmet",
    subtitle: "Predmet je osnova svega — studenti se upisuju na predmet, a sesije se kreiraju po predmetu.",
    icon: <Book size={28} className="text-primary-600" />,
  },
  {
    id: "students",
    title: "Dodajte studente",
    subtitle: "Studenti se registruju sami, ali ih možete upisati na predmet iz menija Studenti ili Predmeti.",
    icon: <Users size={28} className="text-primary-600" />,
  },
  {
    id: "session",
    title: "Zakažite termin",
    subtitle: "Kreiraćemo prvi termin na vašem predmetu.",
    icon: <Calendar size={28} className="text-primary-600" />,
  },
  {
    id: "qr",
    title: "Generišite QR kod",
    subtitle: "QR kod omogućava studentima da skeniranjem evidentiraju prisustvo.",
    icon: <QrCode size={28} className="text-primary-600" />,
  },
] as const;

// ── Step components ────────────────────────────────────────────────────────────

function WelcomeStep({ onNext }: { onNext: () => void }) {
  return (
    <div className="text-center space-y-6">
      <div className="w-20 h-20 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto">
        <span className="text-4xl">👋</span>
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-900">Dobrodošli u Tapiz!</h2>
        <p className="text-sm text-gray-500 mt-2 max-w-xs mx-auto">
          Tapiz je platforma za praćenje prisustva studenata. Ovaj čarobnjak će vas provesti
          kroz osnovna podešavanja za prvi predmet.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 text-left text-sm">
        {[
          { icon: "📚", text: "Kreirajte predmet" },
          { icon: "👥", text: "Upisujte studente" },
          { icon: "📅", text: "Dodajte termine" },
          { icon: "📱", text: "QR skeniranje" },
        ].map((item) => (
          <div key={item.text} className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-100">
            <span className="text-lg">{item.icon}</span>
            <span className="text-gray-700 font-medium">{item.text}</span>
          </div>
        ))}
      </div>
      <button
        onClick={onNext}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        Počnimo <ChevronRight size={16} />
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

  // If assistant already has a subject, allow using it
  if (existingSubjectId && existingSubjectName) {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
          <CheckCircle size={18} className="text-emerald-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-800">Već imate predmet!</p>
            <p className="text-xs text-emerald-700 mt-0.5">
              <strong>{existingSubjectName}</strong> — koristićemo ga za ostatak vodiča.
            </p>
          </div>
        </div>
        <p className="text-sm text-gray-500">Ili kreirajte novi predmet:</p>
        <SubjectCreateForm
          name={name} setName={setName}
          code={code} setCode={setCode}
          threshold={threshold} setThreshold={setThreshold}
          loading={loading} error={error}
          onSubmit={async () => {
            if (!name.trim() || !code.trim()) { setError("Unesite naziv i šifru"); return; }
            setLoading(true); setError("");
            try {
              const res = await subjectService.create(name, code, threshold);
              onNext(res.data.id, res.data.name);
            } catch (e: unknown) {
              const ax = e as import("axios").AxiosError<{ message?: string }>;
              setError(ax.response?.data?.message ?? "Greška");
            } finally { setLoading(false); }
          }}
        />
        <button
          onClick={() => onNext(existingSubjectId, existingSubjectName)}
          className="btn-secondary w-full"
        >
          Koristi {existingSubjectName} →
        </button>
      </div>
    );
  }

  return (
    <SubjectCreateForm
      name={name} setName={setName}
      code={code} setCode={setCode}
      threshold={threshold} setThreshold={setThreshold}
      loading={loading} error={error}
      onSubmit={async () => {
        if (!name.trim() || !code.trim()) { setError("Unesite naziv i šifru"); return; }
        setLoading(true); setError("");
        try {
          const res = await subjectService.create(name, code, threshold);
          onNext(res.data.id, res.data.name);
        } catch (e: unknown) {
          const ax = e as import("axios").AxiosError<{ message?: string }>;
          setError(ax.response?.data?.message ?? "Greška");
        } finally { setLoading(false); }
      }}
    />
  );
}

function SubjectCreateForm({ name, setName, code, setCode, threshold, setThreshold, loading, error, onSubmit }: {
  name: string; setName: (v: string) => void;
  code: string; setCode: (v: string) => void;
  threshold: number; setThreshold: (v: number) => void;
  loading: boolean; error: string;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Naziv predmeta</label>
        <input className="input-field w-full text-sm" placeholder="npr. Baze podataka" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Šifra</label>
          <input className="input-field w-full text-sm" placeholder="npr. BP401" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={20} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Max izostanaka</label>
          <input type="number" className="input-field w-full text-sm" min={1} max={50} value={threshold} onChange={(e) => setThreshold(parseInt(e.target.value) || 30)} />
        </div>
      </div>
      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
      <button onClick={onSubmit} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
        {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Kreiranje...</> : <>Kreiraj predmet <ChevronRight size={16} /></>}
      </button>
    </div>
  );
}

function StudentsStep({ subjectName, onNext }: { subjectName: string; onNext: () => void }) {
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
        <p className="text-sm font-semibold text-blue-800 mb-2">Kako dodati studente?</p>
        <ol className="text-xs text-blue-700 space-y-2">
          <li className="flex gap-2">
            <span className="font-bold shrink-0">1.</span>
            Student se registruje samostalno na <strong>/register</strong> stranici koristeći broj indeksa, smer i godinu upisa.
          </li>
          <li className="flex gap-2">
            <span className="font-bold shrink-0">2.</span>
            Vi kao asistent otvorite <strong>Predmeti → {subjectName} → Upis studenta</strong> i unesete studenta.
          </li>
          <li className="flex gap-2">
            <span className="font-bold shrink-0">3.</span>
            Ili koristite <strong>Studenti → Pregled</strong> za upravljanje svim nalozima.
          </li>
        </ol>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-center">
          <span className="text-2xl">📋</span>
          <p className="text-xs font-medium text-gray-700 mt-1">Link za registraciju</p>
          <p className="text-[10px] text-gray-400 mt-0.5">/register</p>
        </div>
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-center">
          <span className="text-2xl">🔗</span>
          <p className="text-xs font-medium text-gray-700 mt-1">Masovni upis</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Predmeti → Upis</p>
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
    setLoading(true); setError("");
    try {
      const res = await sessionService.generate(subjectId, 1, "Računarske vežbe");
      onNext(res.data.sessionId);
    } catch (e: unknown) {
      const ax = e as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Greška pri kreiranju termina");
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
        <p className="text-xs text-amber-800">
          Kreiraćemo <strong>Termin #1</strong> za predmet <strong>{subjectName}</strong> 
          sa tipom "Računarske vežbe". Možete naknadno kreirati više termina u meniju <strong>Termini</strong>.
        </p>
      </div>

      <div className="space-y-2 text-sm text-gray-600">
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-gray-500">Predmet</span>
          <span className="font-medium">{subjectName}</span>
        </div>
        <div className="flex justify-between py-2 border-b border-gray-100">
          <span className="text-gray-500">Broj termina</span>
          <span className="font-medium">1</span>
        </div>
        <div className="flex justify-between py-2">
          <span className="text-gray-500">Tip</span>
          <span className="font-medium">Računarske vežbe</span>
        </div>
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      <button onClick={handleCreate} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
        {loading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Kreiranje...</> : <>Kreiraj termin <ChevronRight size={16} /></>}
      </button>
    </div>
  );
}

function QrStep({ onFinish, navigate }: { onFinish: () => void; navigate: (path: string) => void }) {
  return (
    <div className="space-y-4 text-center">
      <div className="w-20 h-20 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto">
        <QrCode size={36} className="text-primary-600" />
      </div>
      <div>
        <p className="text-sm text-gray-600">
          Termin je kreiran! QR kod se automatski generiše pri kreiranju termina.
          Idite na stranicu <strong>QR Kod</strong> da vidite i podelite kod sa studentima.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
        <div className="flex items-center gap-2 justify-center mb-2">
          <CheckCircle size={16} className="text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-800">Podešavanje završeno!</p>
        </div>
        <p className="text-xs text-emerald-700">
          Uspešno ste: kreirali predmet, razumeli upis studenata i kreirali prvi termin.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => { onFinish(); navigate("/assistant/qr"); }}
          className="btn-primary text-sm"
        >
          Idi na QR Kod
        </button>
        <button
          onClick={onFinish}
          className="btn-secondary text-sm"
        >
          Idi na početnu
        </button>
      </div>
    </div>
  );
}

// ── Progress indicator ─────────────────────────────────────────────────────────

function ProgressDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i < current
              ? "w-6 h-1.5 bg-primary-600"
              : i === current
              ? "w-4 h-1.5 bg-primary-400"
              : "w-1.5 h-1.5 bg-gray-200"
          }`}
        />
      ))}
    </div>
  );
}

// ── Main wizard ───────────────────────────────────────────────────────────────

export function OnboardingWizard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: subjects = [] } = useMySubjects();

  const [stepIndex, setStepIndex] = useState(0);
  const [dismissed, setDismissed] = useState(() =>
    localStorage.getItem(ONBOARDING_KEY) === "true"
  );

  const [createdSubjectId, setCreatedSubjectId] = useState<number | null>(null);
  const [createdSubjectName, setCreatedSubjectName] = useState<string | null>(null);
  const [, setCreatedSessionId] = useState<number | null>(null);

  const existingSubject = subjects[0];

  const dismiss = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    setDismissed(true);
  };

  // Only show for assistants who haven't seen it
  if (dismissed || user?.role !== "assistant") return null;

  const totalSteps = STEPS.length;
  const step = STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl overflow-hidden"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              {step.icon}
            </div>
            <div>
              <p className="text-xs text-primary-600 font-semibold uppercase tracking-wider">
                Korak {stepIndex + 1} od {totalSteps}
              </p>
              <h3 className="font-semibold text-gray-900 text-sm">{step.title}</h3>
            </div>
          </div>
          <button
            onClick={dismiss}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
            title="Zatvori vodič"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <p className="text-sm text-gray-500 mb-5">{step.subtitle}</p>

          {step.id === "welcome" && (
            <WelcomeStep onNext={() => setStepIndex(1)} />
          )}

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

          {step.id === "qr" && (
            <QrStep onFinish={dismiss} navigate={navigate} />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex items-center justify-between">
          <ProgressDots current={stepIndex} total={totalSteps} />
          {!isFirst && !isLast && (
            <button
              onClick={() => setStepIndex((i) => i - 1)}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              <ChevronLeft size={13} /> Nazad
            </button>
          )}
          {isFirst && (
            <button onClick={dismiss} className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
              Preskoči vodič
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
