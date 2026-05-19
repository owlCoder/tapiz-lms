// Form to initiate account deactivation with a confirmation step.
import { useState, useRef, useEffect } from "react";
import { authService } from "../../../services/authService";
import { Button } from "../../../shared/components/ui/forms/Button";
import { ErrBanner } from "./shared/ErrBanner";
import { X, Alert, Ban } from "../../../shared/components/icons";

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
      if (isAssistant) {
        await authService.deactivateAccount(deactPw);
      } else {
        await authService.deactivateStudentAccount(deactPw);
      }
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
      <div className="flex items-center gap-3 mb-5">
        <div style={{
          width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0,
          background: "rgba(255,122,77,0.08)", border: "1px solid rgba(255,122,77,0.3)",
          color: "var(--color-warn)",
        }}>
          <Ban size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-warn)", marginBottom: 2 }}>
            Deaktivacija naloga
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
            Ova akcija je trajna i ne može se poništiti. Unesite trenutnu lozinku da potvrdite deaktivaciju.
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 600, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--color-txt-4)", marginBottom: 6 }}>
            Trenutna lozinka
          </label>
          <input
            ref={inputRef}
            type="password"
            value={deactPw}
            onChange={(e) => setDeactPw(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleDeactivate()}
            placeholder="••••••••"
            className="input-field"
            style={{ width: "100%", borderColor: "rgba(255,122,77,0.4)" }}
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
