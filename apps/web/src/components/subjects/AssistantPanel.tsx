import { useEffect, useState } from "react";
import { subjectService, SubjectAssistant } from "../../services/subjectService";
import { Spinner } from "../ui/Spinner";

interface AssistantPanelProps {
  subjectId: number;
  subjectName: string;
  isOwner: boolean;
  onShowToast: (msg: string, ok: boolean) => void;
}

export function AssistantPanel({ subjectId, subjectName, isOwner, onShowToast }: AssistantPanelProps) {
  const [assistants, setAssistants] = useState<SubjectAssistant[]>([]);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState<number | null>(null);

  useEffect(() => {
    subjectService.getAssistants(subjectId)
      .then((r) => setAssistants(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [subjectId]);

  const handleAdd = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email) return;
    setAddLoading(true);
    try {
      // Find assistant by email via all assistants endpoint — we need to look them up
      // The API expects assistantId, so we search first
      const allRes = await import("../../services/apiClient").then((m) =>
        m.default.get<{ id: number; firstName: string; lastName: string; email: string }[]>("/assistants")
      );
      const found = allRes.data.find((a) => a.email.toLowerCase() === email);
      if (!found) {
        onShowToast("Asistent sa tim emailom nije pronađen", false);
        return;
      }
      await subjectService.addAssistant(subjectId, found.id);
      setAssistants((prev) => [...prev, { ...found, isOwner: false }]);
      setEmailInput("");
      onShowToast("Asistent dodat", true);
    } catch (e: any) {
      onShowToast(e?.response?.data?.message ?? "Greška pri dodavanju", false);
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemove = async (assistantId: number) => {
    setRemoveLoading(assistantId);
    try {
      await subjectService.removeAssistant(subjectId, assistantId);
      setAssistants((prev) => prev.filter((a) => a.id !== assistantId));
      onShowToast("Asistent uklonjen", true);
    } catch (e: any) {
      onShowToast(e?.response?.data?.message ?? "Greška pri uklanjanju", false);
    } finally {
      setRemoveLoading(null);
    }
  };

  return (
    <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div>
        <h3 className="text-sm font-semibold text-gray-800">Asistenti predmeta</h3>
        <p className="text-xs text-gray-400 mt-0.5">{subjectName}</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-4"><Spinner /></div>
      ) : (
        <div className="space-y-2">
          {assistants.map((a) => (
            <div key={a.id} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                  <span className="text-xs font-bold text-primary-700">
                    {a.firstName[0]}{a.lastName[0]}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{a.firstName} {a.lastName}</p>
                  <p className="text-xs text-gray-400">{a.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {a.isOwner ? (
                  <span className="text-xs bg-primary-100 text-primary-700 font-semibold px-2 py-0.5 rounded-full">Vlasnik</span>
                ) : isOwner ? (
                  <button
                    onClick={() => handleRemove(a.id)}
                    disabled={removeLoading === a.id}
                    className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-lg transition-all disabled:opacity-60"
                  >
                    {removeLoading === a.id ? <Spinner size={12} /> : "Ukloni"}
                  </button>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Ko-asistent</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isOwner && (
        <div className="pt-2 border-t border-gray-100">
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Dodaj ko-asistenta (email)
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              placeholder="email@example.com"
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <button
              onClick={handleAdd}
              disabled={!emailInput.trim() || addLoading}
              className="btn-primary px-3 py-2 text-sm disabled:opacity-60"
            >
              {addLoading ? <Spinner size={14} /> : "+ Dodaj"}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1.5">
            Ko-asistenti mogu upravljati prisustvima i terminima, ali ne mogu dodavati ili uklanjati druge asistente.
          </p>
        </div>
      )}
    </div>
  );
}
