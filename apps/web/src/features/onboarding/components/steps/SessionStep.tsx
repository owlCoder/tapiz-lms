import { useState } from "react";
import { sessionService } from "../../../../features/attendance/services/sessionService";
import { ChevronRight, Alert } from "../../../../shared/components/icons";

interface SessionStepProps {
  subjectId: number;
  subjectName: string;
  onNext: (sessionId: number) => void;
}

export function SessionStep({ subjectId, subjectName, onNext }: SessionStepProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await sessionService.generate(subjectId, 1, "Racunarske vežbe");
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
      <div className="rounded-xl bg-amber-100 border border-amber-100 p-4">
        <p className="text-xs text-amber-800 leading-relaxed">
          Kreiracemo <strong>Termin #1</strong> za predmet <strong>{subjectName}</strong> sa tipom
          &ldquo;Racunarske vežbe&rdquo;. Više termina možete dodati naknadno u meniju{" "}
          <strong>Termini</strong>.
        </p>
      </div>

      <div className="rounded-xl border border-primary-100 divide-y divide-primary-50">
        {[
          { label: "Predmet", value: subjectName },
          { label: "Broj termina", value: "1" },
          { label: "Tip termina", value: "Racunarske vežbe" },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between items-center px-4 py-3 border-b-0">
            <span className="text-xs text-gray-600">{label}</span>
            <span className="text-xs font-semibold text-gray-800">{value}</span>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 flex gap-x-2"><Alert size={16} /> {error}</p>}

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
          <>Kreiranje termina <ChevronRight size={16} /></>
        )}
      </button>
    </div>
  );
}