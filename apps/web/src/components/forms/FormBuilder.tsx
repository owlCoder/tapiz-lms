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
  onSave: (data: {
    title: string;
    description?: string;
    publicToken?: string;
    questions: FormQuestion[];
  }) => Promise<void>;
  onCancel: () => void;
}

export function FormBuilder({ initialForm, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(initialForm?.title ?? "");
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [publicToken, setPublicToken] = useState(initialForm?.publicToken ?? "");
  const [questions, setQuestions] = useState<FormQuestion[]>(
    initialForm?.questions?.map(q => ({ ...q, options: q.options ?? [] })) ?? []
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [slugError, setSlugError] = useState("");

  // Funkcija za generisanje nasumičnog tokena (npr. koristiti nanoid)
  const generateRandomToken = () => {
    const random = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    setPublicToken(random);
    setSlugError("");
  };

  const needsOptions = (type: QuestionType) => ["select","radio","checkbox"].includes(type);

  const addQuestion = () => {
    setQuestions(q => [...q, {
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

  const validateSlug = (slug: string) => {
    if (!slug) return true; // prazno je dozvoljeno – backend će generisati
    // Dozvoljeni karakteri: alfanumerički, crtica i donja crta
    const slugRegex = /^[a-zA-Z0-9_-]{1,64}$/;
    if (!slugRegex.test(slug)) {
      setSlugError("Slug može da sadrži samo slova, brojeve, crticu i donju crtu (max 64 znaka)");
      return false;
    }
    setSlugError("");
    return true;
  };

  const handleSave = async () => {
    if (!title.trim()) { setError("Naslov je obavezan"); return; }
    if (questions.some(q => !q.label.trim())) { setError("Svako pitanje mora imati tekst"); return; }
    const invalid = questions.find(q => needsOptions(q.type) && (!q.options || q.options.length === 0));
    if (invalid) {
      setError("Pitanje koje koristi opcije mora imati bar jednu opciju.");
      return;
    }
    if (!validateSlug(publicToken)) return;

    setError("");
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        publicToken: publicToken.trim() || undefined, // ako je prazno, ne šaljemo – bekend će generisati
        questions: questions.map((q, idx) => ({ ...q, position: idx })),
      };
      await onSave(payload);
    } catch {
        setError("Ovaj javni identifikator je već zauzet. Izaberite drugi.");
    } finally {
      setSaving(false);
    }
  };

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

      {/* Meta informacije – naslov, opis, slug */}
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
        <div>
          <label className="label flex items-center gap-2">
            Javni identifikator (slug)
            <span className="text-gray-400 font-normal text-xs">(opciono)</span>
            <button
              type="button"
              onClick={generateRandomToken}
              className="text-primary-600 hover:text-primary-800 text-xs underline ml-2"
            >
              Generiši nasumično
            </button>
          </label>
          <input
            className={`input-field ${slugError ? "border-red-300" : ""}`}
            placeholder="npr. anketa-2025"
            value={publicToken}
            onChange={e => {
              setPublicToken(e.target.value);
              validateSlug(e.target.value);
            }}
          />
          {slugError && (
            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
              <Icon.Alert size={11} /> {slugError}
            </p>
          )}
          <p className="text-xs text-gray-400 mt-1">
            Ostavite prazno da bi se automatski generisao. Link za popunjavanje: <span className="font-mono text-primary-600">/forms/{publicToken || "[generisano]"}</span>
          </p>
        </div>
      </div>

      {/* Pitanja */}
      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div key={q.id ?? `new-${idx}`} className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
            <div className="flex items-start gap-3">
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