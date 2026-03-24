import { useState, useEffect } from "react";
import { PageHeader } from "../shared/PageHeader";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import * as Icon from "../icons";
import { formService, type Form, type FormResponsesData } from "../../services/formService";

interface Props {
  form: Form;
  onBack: () => void;
}

export function FormResponsesView({ form, onBack }: Props) {
  const [data, setData]       = useState<FormResponsesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(false);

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

  const exportCSV = () => {
    if (!data) return;
    const cols = data.questions.map(q => q.label);
    const header = ["#", "Datum", ...cols].join(";");
    const rows = data.responses.map((r, i) => {
      const vals = data.questions.map(q => {
        const v = r.answers[q.id];
        if (Array.isArray(v)) return v.join(", ");
        return v ?? "";
      });
      return [i + 1, new Date(r.submittedAt).toLocaleString("sr-RS"), ...vals].join(";");
    });
    const csv = [header, ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${form.title.replace(/\s+/g, "_")}_odgovori.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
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
              <Button variant="secondary" icon={<Icon.Download size={14} />} onClick={exportCSV}>
                Izvezi CSV
              </Button>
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
          {data.responses.length === 0 ? (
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
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">#</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap">Datum</th>
                    {data.questions.map(q => (
                      <th key={q.id} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap max-w-48">
                        <span className="block truncate max-w-40" title={q.label}>{q.label}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {data.responses.map((r, i) => (
                    <tr key={r.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-4 py-3 text-xs text-gray-400 font-mono">{i + 1}</td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(r.submittedAt).toLocaleString("sr-RS", {
                          day: "2-digit", month: "2-digit", year: "numeric",
                          hour: "2-digit", minute: "2-digit",
                        })}
                      </td>
                      {data.questions.map(q => {
                        const val = r.answers[q.id];
                        const display = Array.isArray(val) ? val.join(", ") : (val ?? "—");
                        return (
                          <td key={q.id} className="px-4 py-3 text-gray-700 max-w-48">
                            <span className="block truncate max-w-40" title={display}>{display || <span className="text-gray-300">—</span>}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Stats strip */}
          {data.responses.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="card text-center py-4">
                <p className="text-2xl font-bold text-primary-700">{data.responses.length}</p>
                <p className="text-xs text-gray-400 mt-0.5">Ukupno odgovora</p>
              </div>
              <div className="card text-center py-4">
                <p className="text-2xl font-bold text-primary-700">{data.questions.length}</p>
                <p className="text-xs text-gray-400 mt-0.5">Pitanja</p>
              </div>
              <div className="card text-center py-4">
                <p className="text-sm font-semibold text-primary-700">
                  {new Date(data.responses[data.responses.length - 1].submittedAt)
                    .toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">Poslednji odgovor</p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
