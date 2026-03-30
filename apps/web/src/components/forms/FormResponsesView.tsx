import { useState, useEffect } from "react";
import { PageHeader } from "../shared/PageHeader";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import * as Icon from "../icons";
import { FormResponse } from "../../models/forms/FormResponse";
import { Form } from "../../models/forms/Form";
import { FormResponsesData } from "../../models/forms/FormResponsesData";
import { formService } from "../../services/formService";
import { createPortal } from "react-dom";
import { exportFormResponsesExcel, exportFormResponsesPdf } from "../../helpers/useFormExportHelper";
import { useToast } from "../../hooks/useToast";
import { Toast } from "../ui/Toast";

interface Props {
  form: Form;
  onBack: () => void;
}

interface DetailModalProps {
  response: FormResponse;
  questions: { id: number; label: string; type: string; position: number }[];
  index: number;
  onClose: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}

function DetailModal({ response, questions, index, onClose, onPrev, onNext }: DetailModalProps) {
  // Close on Escape, navigate with arrow keys
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose, onPrev, onNext]);

  return createPortal(
    <>
      <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />

        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg">
          {/* Modal header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
            <div>
              <p className="font-semibold text-gray-900 text-sm">Odgovor #{index + 1}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date(response.submittedAt).toLocaleString("sr-RS", {
                  day: "2-digit", month: "2-digit", year: "numeric",
                  hour: "2-digit", minute: "2-digit",
                })}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 hover:bg-gray-100 rounded-lg"
            >
              <Icon.X size={16} />
            </button>
          </div>

          {/* Modal body */}
          <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
            {questions.map((q) => {
              const val = response.answers[q.id];
              const display = Array.isArray(val)
                ? val.filter(Boolean)
                : val
                  ? [val]
                  : [];

              return (
                <div key={q.id}>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                    {q.label}
                  </p>
                  {display.length === 0 ? (
                    <p className="text-sm text-gray-300 italic">Bez odgovora</p>
                  ) : display.length === 1 ? (
                    <p className="text-sm text-gray-800 bg-gray-50 rounded-xl px-3 py-2.5 whitespace-pre-wrap">
                      {display[0]}
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {display.map((item, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-gray-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-400 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {/* Modal footer — navigation */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 shrink-0">
            <button
              onClick={onPrev ?? undefined}
              disabled={!onPrev}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:hover:bg-transparent"
            >
              <Icon.ChevronLeft size={14} /> Prethodni
            </button>
            <span className="text-xs text-gray-400">← →  navigacija</span>
            <button
              onClick={onNext ?? undefined}
              disabled={!onNext}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-100 disabled:hover:bg-transparent"
            >
              Sledeći <Icon.ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

export function FormResponsesView({ form, onBack }: Props) {
  const [data, setData] = useState<FormResponsesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [detailIdx, setDetailIdx] = useState<number | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const { toast, showToast } = useToast();

  const handleExportExcel = async () => {
    if (!data) return;
    setExportingExcel(true);
    try {
      await exportFormResponsesExcel(form.title, data);
      showToast("Excel fajl preuzet.", true);
    } catch {
      showToast("Greška pri izvozu u Excel!", false);
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (!data) return;
    setExportingPdf(true);
    try {
      await exportFormResponsesPdf(form.title, data);
      showToast("PDF preuzet.", true);
    } catch {
      showToast("Greška pri izvozu u PDF!", false);
    } finally {
      setExportingPdf(false);
    }
  };

  useEffect(() => {
    formService.getResponses(form.id)
      .then(r => setData(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [form.id]);

  const copyLink = () => {
    const url = `${window.location.origin}/forms/${form.publicToken}`;
    navigator.clipboard.writeText(url);
  };

  const responses = data?.responses ?? [];
  const questions = data?.questions ?? [];

  // Columns to preview in the table (first 3 questions)
  const previewCols = questions.slice(0, 3);
  const hasMoreCols = questions.length > 3;

  return (
    <>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {/* Detail modal */}
      {detailIdx !== null && data && (
        <DetailModal
          response={responses[detailIdx]}
          questions={questions}
          index={detailIdx}
          onClose={() => setDetailIdx(null)}
          onPrev={detailIdx > 0 ? () => setDetailIdx(i => i! - 1) : null}
          onNext={detailIdx < responses.length - 1 ? () => setDetailIdx(i => i! + 1) : null}
        />
      )}

      <div className="space-y-5">
        <PageHeader
          title={form.title}
          subtitle={`Odgovori · ${data?.responses.length ?? "..."} unosa`}
          action={
            <div className="flex gap-2 flex-wrap">
              <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={copyLink}>
                Kopiraj link
              </Button>
              {data && data.responses.length > 0 && (
                <>
                  <Button
                    variant="secondary"
                    icon={<Icon.Download size={14} />}
                    onClick={handleExportExcel}
                    loading={exportingExcel}
                  >
                    Izvoz u Excel
                  </Button>
                  <Button
                    variant="secondary"
                    icon={<Icon.Download size={14} />}
                    onClick={handleExportPdf}
                    loading={exportingPdf}
                  >
                    Izvoz u PDF
                  </Button>
                </>
              )}
              <Button variant="secondary" icon={<Icon.ChevronLeft size={14} />} onClick={onBack}>
                Nazad
              </Button>
            </div>
          }
        />

        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="card space-y-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                {[0, 1, 2].map(j => (
                  <div key={j} className="space-y-1.5">
                    <Skeleton className="h-3 w-40" />
                    <Skeleton className="h-8 w-full rounded-lg" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="card text-center py-12 text-red-400">
            <Icon.Alert size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">Greška pri učitavanju odgovora.</p>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {responses.length === 0 ? (
              <div className="card text-center py-16 text-gray-400">
                <div className="mb-3 opacity-30 flex justify-center">
                  <Icon.FormIcon size={44} />
                </div>
                <p className="text-sm font-medium">Nema odgovora</p>
                <p className="text-xs mt-1 mb-4">Podelite javni link da biste prikupili odgovore.</p>
                <Button variant="secondary" icon={<Icon.Copy size={14} />} onClick={copyLink}>
                  Kopiraj javni link
                </Button>
              </div>
            ) : (
              <div className="card overflow-x-auto p-0">
                <table className="w-full text-sm min-w-max">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap w-10">#</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Datum</th>
                      {previewCols.map(q => (
                        <th key={q.id} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                          <span className="block truncate max-w-40" title={q.label}>{q.label}</span>
                        </th>
                      ))}
                      {hasMoreCols && (
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                          +{questions.length - 3} polja
                        </th>
                      )}
                      <th className="px-4 py-3 w-24" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {responses.map((r, i) => (
                      <tr
                        key={r.id}
                        className="hover:bg-gray-50/60 transition-colors group"
                      >
                        <td className="px-4 py-3 text-xs text-gray-400 font-mono">{i + 1}</td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                          {new Date(r.submittedAt).toLocaleString("sr-RS", {
                            day: "2-digit", month: "2-digit", year: "numeric",
                            hour: "2-digit", minute: "2-digit",
                          })}
                        </td>
                        {previewCols.map(q => {
                          const val = r.answers[q.id];
                          const display = Array.isArray(val) ? val.join(", ") : (val ?? "");
                          return (
                            <td key={q.id} className="px-4 py-3 text-gray-700 max-w-48">
                              <span className="block truncate max-w-40" title={display}>
                                {display || <span className="text-gray-300">—</span>}
                              </span>
                            </td>
                          );
                        })}
                        {hasMoreCols && (
                          <td className="px-4 py-3">
                            <span className="text-xs text-gray-300">···</span>
                          </td>
                        )}
                        {/* Details button */}
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setDetailIdx(i)}
                            className="flex items-center gap-1.5 ml-auto px-2.5 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          >
                            <Icon.Eye size={12} /> Detalji
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Stats strip */}
            {responses.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="card text-center py-4">
                  <p className="text-2xl font-bold text-primary-700">{responses.length}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Ukupno odgovora</p>
                </div>
                <div className="card text-center py-4">
                  <p className="text-2xl font-bold text-primary-700">{questions.length}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Pitanja</p>
                </div>
                <div className="card text-center py-4">
                  <p className="text-sm font-semibold text-primary-700">
                    {new Date(responses[responses.length - 1].submittedAt)
                      .toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">Poslednji odgovor</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}