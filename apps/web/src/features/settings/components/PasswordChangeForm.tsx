// Form for changing the current user's password.
import { useState } from "react";
import { authService } from "../../../services/authService";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SInput } from "./shared/SInput";
import { ErrBanner } from "./shared/ErrBanner";
import {  X, Check, LockIcon } from "../../../shared/components/icons";

interface PasswordFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function PasswordChangeForm({ onBack, isAssistant }: PasswordFormProps) {
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  const resetPwForm = () => {
    setPwCurrent(""); setPwNew(""); setPwConfirm(""); setPwError(null);
  };

  const handlePasswordSave = async () => {
    setPwError(null);
    if (pwNew.length < 6) { setPwError("Nova lozinka mora imati najmanje 6 karaktera"); return; }
    if (pwNew !== pwConfirm) { setPwError("Lozinke se ne poklapaju"); return; }
    setPwLoading(true);
    try {
      if (isAssistant) await authService.changePasswordAssistant(pwCurrent, pwNew);
      else await authService.changePassword(pwCurrent, pwNew);
      onBack();
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setPwError(ax.response?.data?.message ?? "Greška pri promeni lozinke");
    } finally { setPwLoading(false); }
  };

  return (
    <div style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-center gap-3 mb-5">
        <div style={{
          width: 40, height: 40, display: "grid", placeItems: "center", flexShrink: 0,
          background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.2)",
          color: "var(--color-primary-300)",
        }}>
          <LockIcon size={18} />
        </div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 13, fontWeight: 700, color: "var(--color-txt-1)", marginBottom: 2 }}>
            Promena lozinke
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
            Unesite trenutnu lozinku i izaberite novu. Preporucuje se kombinacija velikih i malih slova, brojeva i simbola.
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SInput label="Trenutna lozinka" type="password" value={pwCurrent} onChange={setPwCurrent} placeholder="••••••••" disabled={pwLoading} />
        <SInput label="Nova lozinka" type="password" value={pwNew} onChange={setPwNew} placeholder="Minimum 6 karaktera" disabled={pwLoading} />
        <SInput label="Potvrdi novu lozinku" type="password" value={pwConfirm} onChange={setPwConfirm} placeholder="••••••••" disabled={pwLoading} />
        {pwError && <ErrBanner msg={pwError} />}
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { resetPwForm(); onBack(); }}>
            Odustani
          </Button>
          <Button variant="primary" fullWidth loading={pwLoading} icon={<Check size={14} />} onClick={handlePasswordSave}>
            Promena lozinke
          </Button>
        </div>
      </div>
    </div>
  );
}
