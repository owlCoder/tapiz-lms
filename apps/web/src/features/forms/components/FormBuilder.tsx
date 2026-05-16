// Drag-and-drop question builder for creating and editing survey forms.
import { useState } from "react";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Form } from "../models/Form";
import { FormQuestion } from "../models/FormQuestion";
import { FormQuestionCard } from "./FormQuestionCard";
import { Alert, Check, Edit, Plus, X } from "../../../shared/components/icons";

interface Props {
  initialForm?: Form;
  onSave: (data: {
    title: string;
    description?: string;
    publicToken?: string;
    openAt?: string | null;
    closeAt?: string | null;
    questions: FormQuestion[];
  }) => Promise<void>;
  onCancel: () => void;
}

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function FormBuilder({ initialForm, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(initialForm?.title ?? "");
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [publicToken] = useState(initialForm?.publicToken ?? "");
  const [openAt, setOpenAt] = useState(toDatetimeLocal(initialForm?.openAt));
  const [closeAt, setCloseAt] = useState(toDatetimeLocal(initialForm?.closeAt));
  const [questions, setQuestions] = useState<FormQuestion[]>(
    initialForm?.questions?.map((q) => ({ ...q, options: q.options ?? [] })) ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addQuestion = () =>
    setQuestions((q) => [...q, { label: "", type: "text", required: false, options: [] }]);

  const updateQ = (idx: number, patch: Partial<FormQuestion>) =>
    setQuestions((q) => q.map((x, i) => (i === idx ? { ...x, ...patch } : x)));

  const removeQ = (idx: number) =>
    setQuestions((q) => q.filter((_, i) => i !== idx));

  const moveQ = (idx: number, dir: -1 | 1) => {
    const next = [...questions];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setQuestions(next);
  };

  const addOption = (idx: number) => updateQ(idx, { options: [...(questions[idx].options ?? []), ""] });
  const updateOption = (qIdx: number, oIdx: number, val: string) => {
    const opts = [...(questions[qIdx].options ?? [])]; opts[oIdx] = val;
    updateQ(qIdx, { options: opts });
  };
  const removeOption = (qIdx: number, oIdx: number) => {
    const opts = [...(questions[qIdx].options ?? [])]; opts.splice(oIdx, 1);
    updateQ(qIdx, { options: opts });
  };

  const handleSave = async () => {
    if (!title.trim()) { setError("Naslov je obavezan"); return; }
    if (questions.some((q) => !q.label.trim())) { setError("Svako pitanje mora imati tekst"); return; }
    const invalid = questions.find(
      (q) => ["select", "radio", "checkbox"].includes(q.type) && (!q.options || q.options.length === 0),
    );
    if (invalid) { setError("Pitanje koje koristi opcije mora imati bar jednu opciju."); return; }
    setError(""); setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        publicToken: publicToken.trim() || undefined,
        openAt: openAt ? new Date(openAt).toISOString() : null,
        closeAt: closeAt ? new Date(closeAt).toISOString() : null,
        questions: questions.map((q, idx) => ({ ...q, position: idx })),
      });
    } catch {
      setError("Ovaj javni identifikator je vec zauzet. Izaberite drugi.");
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      {/* Header with icon, title, and subtitle */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          {initialForm ? <Edit size={18} className="text-primary-600" /> :
            <Plus size={18} className="text-primary-600" />}
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            {initialForm ? "Uredivanje forme" : "Nova forma"}
          </h3>
          <p className="text-xs text-primary-600 mt-0.5">
            Dodajte pitanja i podelite javni link
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
          <Alert size={15} className="shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {/* Form meta */}
      <div className="card space-y-4">
        <div>
          <label className="label">Naslov forme *</label>
          <input className="input-field" placeholder="npr. Anketa o kvalitetu nastave"
            value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">Opis <span className="text-gray-400 font-normal">(opciono)</span></label>
          <textarea className="input-field resize-none" rows={2} placeholder="Kratko objašnjenje svrhe forme..."
            value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label className="label">Datum otvaranja <span className="text-gray-400 font-normal">(opciono)</span></label>
            <input
              type="datetime-local"
              className="input-field text-sm"
              value={openAt}
              onChange={(e) => setOpenAt(e.target.value)}
            />
            <p className="text-[11px] text-gray-400 mt-1">Forma nece biti dostupna pre ovog trenutka.</p>
          </div>
          <div>
            <label className="label">Datum zatvaranja <span className="text-gray-400 font-normal">(opciono)</span></label>
            <input
              type="datetime-local"
              className="input-field text-sm"
              value={closeAt}
              onChange={(e) => setCloseAt(e.target.value)}
            />
            <p className="text-[11px] text-gray-400 mt-1">Forma nece prihvatati odgovore posle ovog trenutka.</p>
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-3">
        {questions.map((q, idx) => (
          <FormQuestionCard
            key={q.id ?? `new-${idx}`}
            question={q}
            index={idx}
            total={questions.length}
            onUpdate={(patch) => updateQ(idx, patch)}
            onRemove={() => removeQ(idx)}
            onMove={(dir) => moveQ(idx, dir)}
            onAddOption={() => addOption(idx)}
            onUpdateOption={(oIdx, val) => updateOption(idx, oIdx, val)}
            onRemoveOption={(oIdx) => removeOption(idx, oIdx)}
          />
        ))}

        <button onClick={addQuestion}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 hover:border-primary-300 hover:bg-primary-50/50 rounded-2xl text-sm text-gray-400 hover:text-primary-600 transition-all">
          <Plus size={16} />Dodavanje pitanja
        </button>

        <div className="flex gap-2 mt-5 justify-start">
          <Button variant="primary" className="w-1/2 sm:w-auto" icon={<Check size={16} />} onClick={handleSave} loading={saving}>
            {saving ? "Cuvanje..." : "Cuvanje forme"}
          </Button>
          <Button variant="secondary" className="w-1/2 sm:w-auto" icon={<X size={16} />} onClick={onCancel}>Odustani</Button>

        </div>
      </div>
    </div>
  );
}
