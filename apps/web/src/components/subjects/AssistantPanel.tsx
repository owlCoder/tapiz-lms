// Panel for adding and removing co-assistants on a subject by email.
import { useEffect, useState } from "react";
import { subjectService, SubjectAssistant } from "../../services/subjectService";
import { Button } from "../ui/forms/Button";
import { Skeleton } from "../ui/feedback/Skeleton";
import { UserMinus, Plus, Users } from "../icons";

interface AssistantPanelProps {
  subjectId: number;
  subjectName: string;
  isOwner: boolean;
  onShowToast: (msg: string, ok: boolean) => void;
}

export function AssistantPanel({
  subjectId,
  subjectName,
  isOwner,
  onShowToast,
}: AssistantPanelProps) {
  const [assistants, setAssistants] = useState<SubjectAssistant[]>([]);
  const [loading, setLoading] = useState(true);
  const [emailInput, setEmailInput] = useState("");
  const [addLoading, setAddLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState<number | null>(null);

  useEffect(() => {
    subjectService
      .getAssistants(subjectId)
      .then((r) => setAssistants(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [subjectId]);

  const handleAdd = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email) return;
    setAddLoading(true);
    try {

      const found = await subjectService.searchAssistantByEmail(email);
      if (!found) {
        onShowToast("Asistent sa tim emailom nije pronađen", false);
        return;
      }
      await subjectService.addAssistant(subjectId, found.id);
      setAssistants((prev) => [...prev, { ...found, isOwner: false }]);
      setEmailInput("");
      onShowToast("Asistent dodat", true);
    } catch {
      onShowToast("Greška pri dodavanju", false);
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
    } catch {
      onShowToast("Greška pri uklanjanju", false);
    } finally {
      setRemoveLoading(null);
    }
  };

  return (
    <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div>
        <div className="flex gap-x-2">
          <Users className="flex" />
          <h3 className="text-sm font-semibold text-gray-800">Asistenti predmeta</h3>
        </div>
        <p className="text-xs text-primary-700 mt-0.5">{subjectName}</p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-xl"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-7 w-16 rounded-lg" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {assistants.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-xl"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                  <span className="text-xs font-bold text-primary-700">
                    {a.firstName[0]}
                    {a.lastName[0]}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {a.firstName} {a.lastName}
                  </p>
                  <p className="text-xs text-primary-600">{a.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {a.isOwner ? (
                  <span className="text-xs bg-primary-100 text-primary-700 font-semibold px-2 py-0.5 rounded-full">
                    Vlasnik
                  </span>
                ) : isOwner ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleRemove(a.id)}
                    loading={removeLoading === a.id}
                    icon={<UserMinus size={12} />}
                  >
                    Ukloni
                  </Button>
                ) : (
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                    Ko-asistent
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {isOwner && (
        <div className="pt-2 border-t border-gray-100">
          <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1">
            Dodavanje saradnika (email)
          </label>
          <p className="text-xs text-gray-400 mb-2">
            Dodati asistenti mogu upravljati prisustvima i terminima, ali ne mogu dodavati
            ili uklanjati druge asistente.
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              placeholder="novi.asistent@uns.ac.rs"
              className="flex-1 input-field"
            />
            <Button
              variant="primary"
              onClick={handleAdd}
              disabled={!emailInput.trim()}
              loading={addLoading}
              icon={<Plus size={14} />}
            >
              Dodaj
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
