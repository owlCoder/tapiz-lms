// Form to initiate account deactivation with a confirmation step.
import { useState, useRef, useEffect } from "react";
import apiClient from "../../../services/apiClient";
import { Button } from "../../ui/forms/Button";
import { ErrBanner } from "./SettingsSection";
import { X, Alert, Ban } from "../../icons";

interface DeactivationFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function DeactivationForm({ onBack, isAssistant }: DeactivationFormProps) {
  const [deactPw, setDeactPw] = useState("");
  const [deactErr, setDeactErr] = useState<string | null>(null);
  const [deactLoading, setDeactLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const handleDeactivate = async () => {
    if (!deactPw) {
      setDeactErr("Unesite lozinku za potvrdu");
      return;
    }
    setDeactLoading(true);
    setDeactErr(null);
    try {
      const endpoint = isAssistant ? "/auth/deactivate-account" : "/auth/deactivate-student-account";
      await apiClient.post(endpoint, { password: deactPw });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setDeactErr(ax.response?.data?.message ?? "Greška pri deaktivaciji");
    } finally {
      setDeactLoading(false);
    }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-2 mb-4">
        <h3 className="text-sm font-semibold" style={{ color: "var(--s-text)" }}>
          Deaktivacija naloga
        </h3>
      </div>

      <div className="flex items-center gap-3 mb-5 px-1">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-red-600 bg-red-100">
          <Ban size={20} />
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--s-muted)" }}>
          Ova akcija je trajna i ne može se poništiti. Unesite trenutnu lozinku da potvrdite deaktivaciju.
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Trenutna lozinka</label>
          <input
            ref={inputRef}
            type="password"
            value={deactPw}
            onChange={(e) => setDeactPw(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleDeactivate()}
            placeholder="••••••••"
            className="input-field focus:ring-red-500 focus:border-red-500"
            disabled={deactLoading}
          />
        </div>

        {deactErr && <ErrBanner msg={deactErr} />}

        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onBack}>
            Odustani
          </Button>
          <Button variant="danger" fullWidth loading={deactLoading} icon={<Alert size={14} />} onClick={handleDeactivate}>
            Deaktiviraj nalog
          </Button>
        </div>
      </div>
    </div>
  );
}
