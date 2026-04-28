import { useState } from "react";
import { subjectService } from "../../../services/subjectService";
import { CheckCircle, Alert, ChevronRight } from "../../icons";

interface SubjectStepProps {
  onNext: (subjectId: number, subjectName: string) => void;
  existingSubjectId?: number;
  existingSubjectName?: string;
}

export function SubjectStep({ onNext, existingSubjectId, existingSubjectName }: SubjectStepProps) {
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
              <strong>{existingSubjectName}</strong> — možete nastaviti sa njim ili kreirati novi.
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

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 flex gap-x-2"><Alert size={16} /> {error}</p>}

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