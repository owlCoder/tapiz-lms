// Public survey form page accessible via a token link without authentication.
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { Button } from "../../shared/components/ui/forms/Button";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import * as Icon from "../../shared/components/icons";
import { Form } from "../../features/forms/models/Form";
import { FormQuestion } from "../../features/forms/models/FormQuestion";
import { formService } from "../../features/forms/services/formService";

type Answers = Record<string, string | string[]>;

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("sr-Latn-RS", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function getFormStatus(form: Form): "open" | "not-yet-open" | "closed" {
  if (!form.isActive) return "closed";
  const now = Date.now();
  if (form.openAt && new Date(form.openAt).getTime() > now) return "not-yet-open";
  if (form.closeAt && new Date(form.closeAt).getTime() < now) return "closed";
  return "open";
}

export default function PublicFormPage() {
  const { t } = useTranslation("forms");
  const { token } = useParams<{ token: string }>();
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {

    if (!token) {

      Promise.resolve().then(() => { setNotFound(true); setLoading(false); });
      return;
    }
    formService
      .getPublic(token)
      .then((r) => {
        const fetchedForm = r.data;
        // Provera da li je forma validna (npr. ima title i pitanja)
        if (!fetchedForm || !fetchedForm.title || !Array.isArray(fetchedForm.questions)) {
          setNotFound(true);
        } else {
          setForm(fetchedForm);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [token]);

  const setAnswer = (qId: number, val: string | string[]) => {
    setAnswers(a => ({ ...a, [qId]: val }));
    if (errors[qId]) setErrors(e => { const n = { ...e }; delete n[qId]; return n; });
  };

  const validate = () => {
    if (!form) return false;
    const errs: Record<string, string> = {};
    for (const q of form.questions ?? []) {
      if (!q.required) continue;
      const v = answers[q.id!];
      if (!v || (Array.isArray(v) ? v.length === 0 : v.trim() === "")) {
        errs[q.id!] = t("public.requiredField");
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !token) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await formService.submitPublic(token, answers);
      setSubmitted(true);
    } catch {
      setSubmitError("Greška pri slanju odgovora. Pokušajte ponovo.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        { }
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="h-2 skeleton rounded-none" />
          <div className="px-6 py-5 space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        { }
        {[0, 1, 2].map(i => (
          <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-5 space-y-3">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
        { }
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Icon.Alert size={64} className="text-red-800" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Forma nije dostupna</h1>
        <p className="text-gray-400 text-sm">Ova forma ne postoji ili je deaktivirana.</p>
      </div>
    </div>
  );

  const formStatus = form ? getFormStatus(form) : "closed";

  if (formStatus === "not-yet-open" || formStatus === "closed") return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-amber-100">
          <Icon.Clock size={28} className="text-amber-500" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Forma je zatvorena</h1>
        {formStatus === "not-yet-open" && form?.openAt ? (
          <p className="text-gray-500 text-sm">
            Forma se otvara{" "}
            <span className="font-semibold text-gray-700">{fmtDateTime(form.openAt)}</span>
          </p>
        ) : (
          <p className="text-gray-400 text-sm">Ova forma trenutno ne prima odgovore.</p>
        )}
      </div>
    </div>
  );

  if (submitted) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Icon.Check size={64} className="text-emerald-500" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2">Hvala!</h1>
        <p className="text-gray-400 text-sm">Vaš odgovor je uspešno poslat.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        {form!.closeAt && (
          <div className="flex items-center gap-2.5 px-4 py-3 bg-primary-100 border border-primary-700 rounded-xl text-sm text-primary-700">
            <Icon.Clock size={14} className="shrink-0" />
            <span>{t("public.openUntil")} <strong>{fmtDateTime(form!.closeAt)}</strong></span>
          </div>
        )}
        { }
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="h-2" style={{ background: "linear-gradient(90deg, var(--color-primary-700), var(--color-primary-500))" }} />
          <div className="px-6 py-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "linear-gradient(135deg, var(--color-primary-700), var(--color-primary-500))" }}>
                <Icon.LogoMark size={32} className="text-white" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Tapiz · Forme</p>
              </div>
            </div>
            <h1 className="text-xl font-bold text-gray-900">{form!.title}</h1>
            {form!.description && (
              <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{form!.description}</p>
            )}
          </div>
        </div>

        { }
        {(form!.questions ?? []).map((q: FormQuestion, idx) => (
          <div key={q.id ?? idx} className="bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-5 space-y-3">
            <label className="block">
              <span className="text-sm font-semibold text-gray-800">
                {idx + 1}. {q.label}
                {q.required && <span className="text-red-500 ml-1">*</span>}
              </span>
            </label>

            {q.type === "text" && (
              <input
                className="input-field w-full"
                placeholder={t("public.textPlaceholder")}
                value={(answers[q.id!] as string) ?? ""}
                onChange={e => setAnswer(q.id!, e.target.value)}
              />
            )}

            {q.type === "textarea" && (
              <textarea
                className="input-field w-full resize-none"
                rows={3}
                placeholder={t("public.textPlaceholder")}
                value={(answers[q.id!] as string) ?? ""}
                onChange={e => setAnswer(q.id!, e.target.value)}
              />
            )}

            {q.type === "number" && (
              <input
                type="number"
                className="input-field w-full"
                placeholder={t("public.numberPlaceholder")}
                value={(answers[q.id!] as string) ?? ""}
                onChange={e => setAnswer(q.id!, e.target.value)}
              />
            )}

            {q.type === "select" && (
              <select
                className="input-field w-full"
                value={(answers[q.id!] as string) ?? ""}
                onChange={e => setAnswer(q.id!, e.target.value)}
              >
                <option value="">— Izaberite opciju —</option>
                {q.options.map((opt, i) => (
                  <option key={i} value={opt}>{opt}</option>
                ))}
              </select>
            )}

            {errors[q.id!] && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <Icon.Alert size={11} /> {errors[q.id!]}
              </p>
            )}
          </div>
        ))}

        { }
        {submitError && (
          <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
            <Icon.Alert size={14} className="shrink-0 mt-0.5" /> {submitError}
          </div>
        )}

        <Button
          variant="primary"
          fullWidth
          size="lg"
          loading={submitting}
          onClick={handleSubmit}
          icon={<Icon.Check size={15} />}
        >
          {submitting ? t("public.submitting") : t("public.submit")}
        </Button>

        <p className="text-center text-xs text-primary-700 italic pb-6">
          Tapiz · Tapiz Labs &copy; {new Date().getFullYear()} · Sva prava zadržana.
        </p>
      </div>
    </div>
  );
}
