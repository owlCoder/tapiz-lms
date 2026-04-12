import { useRef, useState } from "react";
import { RestoreResult, backupService } from "../../../services/backupService";
import { Button } from "../../ui/Button";
import { Alert, Backup, CheckCircle, Download, Upload, X } from '../../icons';
import { createPortal } from "react-dom";

interface BackupPanelProps {
  subjectId: number;
  subjectName: string;
  onShowToast: (msg: string, ok: boolean) => void;
}

type Phase = "idle" | "exporting" | "importing" | "result";

export function BackupPanel({ subjectId, subjectName, onShowToast }: BackupPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<RestoreResult | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // ── Export ──────────────────────────────────────────────────────────────
  const handleExport = async () => {
    setPhase("exporting");
    try {
      const res = await backupService.exportSubject(subjectId);
      const blob = new Blob([res.data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup-${subjectName.replace(/\s+/g, "_")}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast("Backup uspešno preuzet", true);
    } catch {
      onShowToast("Greška pri izvozu backup-a", false);
    } finally {
      setPhase("idle");
    }
  };

  // ── File selection ───────────────────────────────────────────────────────
  const processFile = (file: File) => {
    if (!file.name.endsWith(".json")) {
      onShowToast("Dozvoljeni su samo JSON fajlovi", false);
      return;
    }
    setPendingFile(file);
    setConfirmRestore(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // ── Restore ──────────────────────────────────────────────────────────────
  const handleRestore = async () => {
    if (!pendingFile) return;
    setConfirmRestore(false);
    setPhase("importing");
    setResult(null);

    try {
      const text = await pendingFile.text();
      const backup = JSON.parse(text);
      const res = await backupService.restoreSubject(subjectId, backup);
      setResult(res.data);
      setPhase("result");
      onShowToast("Restauracija završena", true);
    } catch (e: unknown) {
      const err = e as import("axios").AxiosError<{ message?: string }>;
      const msg = err.response?.data?.message ?? "Greška pri restauraciji";
      onShowToast(msg, false);
      setPhase("idle");
    } finally {
      setPendingFile(null);
    }
  };

  return (
    <div className="card space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Header */}
      <div>
         <div className="flex">
          <Backup size={18} className="text-primary-600 mr-2 mt-0.5" />
          <h3 className="text-sm font-semibold text-gray-800">Rezervna kopija</h3>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">{subjectName}</p>
      </div>

      {/* Export section */}
      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center shrink-0 mt-0.5">
            <Download size={14} className="text-primary-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800">Izvoz rezervne kopije</p>
            <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
              Preuzimanje JSON datoteke sa svim podacima predmeta: upisanim studentima, terminima, prisustvima i tabelama bodova.
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleExport}
          loading={phase === "exporting"}
          icon={<Download size={13} />}
          className="px-4"
        >
          Preuzimanje rezervne kopije
        </Button>
      </div>

      {/* Restore section */}
      <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center shrink-0 mt-0.5">
            <Upload size={14} className="text-amber-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-800">Uvoz podataka iz kopije</p>
            <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
              Restauriranje podataka iz JSON backup fajla. Studenti, termini i tabele bodova koji već postoje neće biti duplirani.
            </p>
          </div>
        </div>

        {/* Result panel */}
      {phase === "result" && result && (
        <div className="rounded-xl border bg-emerald-200/25 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle size={16} className="text-green-700 shrink-0" />
            <p className="text-sm font-semibold text-green-700">Restauracija završena</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              { label: "Upisani studenti", value: result.enrolledStudents },
              { label: "Termini", value: result.sessionsRestored },
              { label: "Prisutnosti", value: result.attendancesRestored },
              { label: "Tabele bodova", value: result.scoreSheetsRestored },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white rounded-lg px-3 py-2 flex items-center justify-between">
                <span className="text-gray-500">{label}</span>
                <span className="font-bold text-gray-800">{value}</span>
              </div>
            ))}
          </div>
          {result.warnings.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-700">Upozorenja ({result.warnings.length}):</p>
              <ul className="space-y-0.5">
                {result.warnings.map((w, i) => (
                  <li key={i} className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1">
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`
            relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all duration-150
            ${dragOver
              ? "border-primary-400 bg-primary-50"
              : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
            }
          `}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex flex-col items-center gap-1.5">
            <Upload size={20} className={dragOver ? "text-primary-500" : "text-gray-300"} />
            <p className="text-xs font-medium text-gray-600">
              {dragOver ? "Otpustite fajl ovde" : "Prevucite JSON sa podacima ili klik za manuelni izbor"}
            </p>
            <p className="text-xs text-gray-400">Samo .json fajlovi</p>
          </div>
        </div>       
        
      </div>

      {/* Confirm dialog */}
      {confirmRestore && pendingFile && (
        createPortal(
          <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setConfirmRestore(!confirmRestore)}
            />
            <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                    <Alert size={18} className="text-red-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">Potvrda restauracije</h4>
                    <p className="text-xs text-gray-400 mt-0.5">{pendingFile.name}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Ova akcija će dodati podatke iz rezervne kopije fajla u predmet <strong>{subjectName}</strong>.
                </p>
                <p className="text-red-600 text-sm">Postojeći podaci <strong>će biti obrisani</strong>!</p>
                <div className="flex gap-2 pt-1">
                  <Button variant="secondary" size="sm" fullWidth icon={<X size={14} />} onClick={() => { setConfirmRestore(false); setPendingFile(null); }}>
                    Odustani
                  </Button>
                  <Button variant="primary" size="sm" fullWidth onClick={handleRestore} icon={<Upload size={13} />}>
                    Vraćanje podataka
                  </Button>
                </div>
              </div> </div>
          </div>,
          document.body
        )
      )}
    </div>
  );
}
