// Drag-and-drop question builder for creating and editing survey forms.
import { useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import { Button } from "../ui/forms/Button";
import * as Icon from "../icons";
import { Form } from "../../models/forms/Form";
import { FormQuestion } from "../../models/forms/FormQuestion";
import { FormQuestionCard } from "./FormQuestionCard";

interface Props {
  initialForm?: Form;
  onSave: (data: {
    title: string;
    description?: string;
    publicToken?: string;
    questions: FormQuestion[];
  }) => Promise<void>;
  onCancel: () => void;
}

export function FormBuilder({ initialForm, onSave, onCancel }: Props) {
  const [title, setTitle]             = useState(initialForm?.title ?? "");
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [publicToken]                 = useState(initialForm?.publicToken ?? "");
  const [questions, setQuestions]     = useState<FormQuestion[]>(
    initialForm?.questions?.map((q) => ({ ...q, options: q.options ?? [] })) ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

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

  const addOption    = (idx: number) => updateQ(idx, { options: [...(questions[idx].options ?? []), ""] });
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
      (q) => ["select","radio","checkbox"].includes(q.type) && (!q.options || q.options.length === 0),
    );
    if (invalid) { setError("Pitanje koje koristi opcije mora imati bar jednu opciju."); return; }
    setError(""); setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        publicToken: publicToken.trim() || undefined,
        questions: questions.map((q, idx) => ({ ...q, position: idx })),
      });
    } catch {
      setError("Ovaj javni identifikator je već zauzet. Izaberite drugi.");
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={initialForm ? "Uredi formu" : "Nova forma"}
        subtitle="Dodajte pitanja i podelite javni link"
        action={
          <div className="flex gap-2">
            <Button variant="secondary" icon={<Icon.X size={14} />} onClick={onCancel}>Odustani</Button>
            <Button variant="primary" icon={<Icon.Check size={14} />} onClick={handleSave} loading={saving}>
              {saving ? "Čuvanje..." : "Čuvanje forme"}
            </Button>
          </div>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
          <Icon.Alert size={15} className="shrink-0 mt-0.5" /> {error}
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
          <Icon.Plus size={16} />Dodaj pitanje
        </button>
      </div>
    </div>
  );
}
