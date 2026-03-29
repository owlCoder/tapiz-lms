import { useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import { Button } from "../ui/Button";
import * as Icon from "../icons";
import type { Form, FormQuestion, QuestionType } from "../../services/formService";

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "text",     label: "Kratak tekst" },
  { value: "textarea", label: "Dugačak tekst" },
  { value: "number",   label: "Broj" },
  { value: "select",   label: "Padajuća lista" },
  { value: "radio",    label: "Jedan odgovor" },
  { value: "checkbox", label: "Više odgovora" },
];

interface Props {
  initialForm?: Form;
  onSave: (data: { title: string; description?: string; questions: FormQuestion[] }) => Promise<void>;
  onCancel: () => void;
}

export function FormBuilder({ initialForm, onSave, onCancel }: Props) {
  const [title, setTitle]             = useState(initialForm?.title ?? "");
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [questions, setQuestions]     = useState<FormQuestion[]>(
    // Preserve existing question IDs so backend can UPDATE instead of DELETE+INSERT.
    // New questions added during editing will have no id (undefined), signalling INSERT.
    initialForm?.questions ?? [],
  );
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");

  const addQuestion = () => {
    setQuestions(q => [...q, {
      // No `id` — backend will INSERT this as a new question
      label: "", type: "text", required: false, options: [],
    }]);
  };

  const updateQ = (idx: number, patch: Partial<FormQuestion>) => {
    setQuestions(q => q.map((x, i) => i === idx ? { ...x, ...patch } : x));
  };

  const removeQ = (idx: number) => {
    setQuestions(q => q.filter((_, i) => i !== idx));
  };

  const moveQ = (idx: number, dir: -1 | 1) => {
    const next = [...questions];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setQuestions(next);
  };

  const addOption = (idx: number) => {
    updateQ(idx, { options: [...(questions[idx].options ?? []), ""] });
  };

  const updateOption = (qIdx: number, oIdx: number, val: string) => {
    const opts = [...(questions[qIdx].options ?? [])];
    opts[oIdx] = val;
    updateQ(qIdx, { options: opts });
  };

  const removeOption = (qIdx: number, oIdx: number) => {
    const opts = [...(questions[qIdx].options ?? [])];
    opts.splice(oIdx, 1);
    updateQ(qIdx, { options: opts });
  };

  const handleSave = async () => {
    if (!title.trim()) { setError("Naslov je obavezan"); return; }
    if (questions.some(q => !q.label.trim())) { setError("Svako pitanje mora imati tekst"); return; }
    setError("");
    setSaving(true);
    try {
      await onSave({ title: title.trim(), description: description.trim() || undefined, questions });
    } catch {
      setError("Greška pri čuvanju forme");
      setSaving(false);
    }
  };

  const needsOptions = (type: QuestionType) => ["select","radio","checkbox"].includes(type);

  return (
    <div className="space-y-5">
      <PageHeader
        title={initialForm ? "Uredi formu" : "Nova forma"}
        subtitle="Dodajte pitanja i podelite javni link"
        action={
          <div className="flex gap-2">
            <Button variant="secondary" icon={<Icon.X size={14} />} onClick={onCancel}>
              Otkaži
            </Button>
            <Button variant="primary" icon={<Icon.Check size={14} />} onClick={handleSave} loading={saving}>
              {saving ? "Čuvanje..." : "Sačuvaj formu"}
            </Button>
          </div>
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
          <Icon.Alert size={15} className="shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {/* Meta */}
      <div className="card space-y-4">
        <div>
          <label className="label">Naslov forme *</label>
          <input
            className="input-field"
            placeholder="npr. Anketa o kvalitetu nastave"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Opis <span className="text-gray-400 font-normal">(opciono)</span></label>
          <textarea
            className="input-field resize-none"
            rows={2}
            placeholder="Kratko objašnjenje svrhe forme..."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div key={q.id ?? `new-${idx}`} className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="flex items-start gap-3">
              {/* Drag handle / position */}
              <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
                <button
                  onClick={() => moveQ(idx, -1)}
                  disabled={idx === 0}
                  className="text-gray-300 hover:text-gray-500 disabled:opacity-20 transition-colors"
                  title="Pomeri gore"
                >
                  <Icon.ChevronUp size={14} />
                </button>
                <span className="text-xs text-gray-300 font-mono">{idx + 1}</span>
                <button
                  onClick={() => moveQ(idx, 1)}
                  disabled={idx === questions.length - 1}
                  className="text-gray-300 hover:text-gray-500 disabled:opacity-20 transition-colors"
                  title="Pomeri dole"
                >
                  <Icon.ChevronDown size={14} />
                </button>
              </div>

              <div className="flex-1 space-y-3 min-w-0">
                {/* Question text + type */}
                <div className="flex gap-2 flex-wrap">
                  <input
                    className="input-field flex-1 min-w-0"
                    placeholder={`Pitanje ${idx + 1}`}
                    value={q.label}
                    onChange={e => updateQ(idx, { label: e.target.value })}
                  />
                  <select
                    className="input-field w-44 shrink-0"
                    value={q.type}
                    onChange={e => updateQ(idx, { type: e.target.value as QuestionType, options: [] })}
                  >
                    {QUESTION_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                {/* Options for select/radio/checkbox */}
                {needsOptions(q.type) && (
                  <div className="pl-1 space-y-2">
                    <p className="text-xs font-medium text-gray-500">Opcije</p>
                    {(q.options ?? []).map((opt, oIdx) => (
                      <div key={oIdx} className="flex gap-2">
                        <input
                          className="input-field flex-1 text-sm py-1.5"
                          placeholder={`Opcija ${oIdx + 1}`}
                          value={opt}
                          onChange={e => updateOption(idx, oIdx, e.target.value)}
                        />
                        <button
                          onClick={() => removeOption(idx, oIdx)}
                          className="text-gray-300 hover:text-red-400 transition-colors"
                        >
                          <Icon.X size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addOption(idx)}
                      className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 transition-colors"
                    >
                      <Icon.Plus size={12} /> Dodaj opciju
                    </button>
                  </div>
                )}

                {/* Required toggle */}
                <label className="flex items-center gap-2 cursor-pointer w-fit">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={e => updateQ(idx, { required: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-xs text-gray-500">Obavezno polje</span>
                </label>
              </div>

              {/* Delete */}
              <button
                onClick={() => removeQ(idx)}
                className="text-gray-300 hover:text-red-400 transition-colors shrink-0 mt-1"
                title="Ukloni pitanje"
              >
                <Icon.Trash size={15} />
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={addQuestion}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-gray-200 hover:border-primary-300 hover:bg-primary-50/50 rounded-2xl text-sm text-gray-400 hover:text-primary-600 transition-all"
        >
          <Icon.Plus size={16} />
          Dodaj pitanje
        </button>
      </div>
    </div>
  );
}