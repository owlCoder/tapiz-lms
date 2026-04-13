import { useState } from "react";
import { hoverBtn, leaveBtn } from "../../../helpers/settingsDialogHelper";
import { authService } from "../../../services/authService";
import { Button } from "../../ui/forms/Button";
import { SInput, ErrBanner } from "./SettingsSection";
import { ChevronLeft, X, Check, LockIcon } from "../../icons";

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
      <div className="flex items-center gap-2 mb-4">
        <button
          className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg"
          style={{ color: "var(--s-text-soft)", border: "1px solid var(--s-border)", background: "transparent", transition: "background .1s, color .1s" }}
          onMouseEnter={e => hoverBtn(e.currentTarget, "var(--s-hover)", "var(--s-text)")}
          onMouseLeave={e => leaveBtn(e.currentTarget, "var(--s-text-soft)")}
          onClick={() => { resetPwForm(); onBack(); }}>
          <ChevronLeft size={14} /> Nazad
        </button>
        <h3 className="text-sm font-semibold" style={{ color: "var(--s-text)" }}>Promena lozinke</h3>
      </div>

      <div className="flex items-center gap-3 mb-5 px-1">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "var(--s-icon-bg)", color: "var(--s-accent)" }}>
          <LockIcon />
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--s-muted)" }}>
          Unesite trenutnu lozinku i izaberite novu. Preporučuje se kombinacija velikih i malih slova, brojeva i simbola.
        </p>
      </div>

      <div className="space-y-3">
        <SInput label="Trenutna lozinka" type="password" value={pwCurrent} onChange={setPwCurrent} placeholder="••••••••" disabled={pwLoading} />
        <SInput label="Nova lozinka" type="password" value={pwNew} onChange={setPwNew} placeholder="Minimum 6 karaktera" disabled={pwLoading} />
        <SInput label="Potvrdi novu lozinku" type="password" value={pwConfirm} onChange={setPwConfirm} placeholder="••••••••" disabled={pwLoading} />
        {pwError && <ErrBanner msg={pwError} />}
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { resetPwForm(); onBack(); }}>
            Otkaži
          </Button>
          <Button variant="primary" fullWidth loading={pwLoading} icon={<Check size={14} />} onClick={handlePasswordSave}>
            Sačuvaj lozinku
          </Button>
        </div>
      </div>
    </div>
  );
}