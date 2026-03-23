import { useState, useEffect, useRef } from "react";
import apiClient from "../../../services/apiClient";
import * as Icon from "../../icons";
import { Button } from "../../ui/Button";
import { ErrBanner } from "./SettingsSection";

interface DeactivationConfirmProps {
  onCancel: () => void;
  isAssistant: boolean;
}

export function DeactivationConfirm({ onCancel, isAssistant }: DeactivationConfirmProps) {
  const [deactPw, setDeactPw] = useState("");
    const [deactErr, setDeactErr] = useState<string | null>(null);
    const [deactLoading, setDeactLoading] = useState(false);
    const deactRef = useRef<HTMLInputElement>(null);
  
    useEffect(() => {
      setTimeout(() => deactRef.current?.focus(), 60);
    }, []);
  
    const handleDeactivate = async () => {
      if (!deactPw) { setDeactErr("Unesite lozinku za potvrdu"); return; }
      setDeactLoading(true); setDeactErr(null);
      try {
        const endpoint = isAssistant ? "/auth/deactivate-account" : "/auth/deactivate-student-account";
        await apiClient.post(endpoint, { password: deactPw });
        localStorage.removeItem("token"); localStorage.removeItem("user");
        window.location.href = "/login";
      } catch (err: unknown) {
        const ax = err as import("axios").AxiosError<{ message?: string }>;
        setDeactErr(ax.response?.data?.message ?? "Greška pri deaktivaciji");
      } finally { setDeactLoading(false); }
    };
  
    return (
      <div className="mt-1.5 rounded-xl p-4 space-y-3"
        style={{ animation: "var(--animate-fade-in-up)", background: "var(--s-danger-panel)", border: "1px solid var(--s-danger-border)" }}>
        <div className="flex items-start gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
            style={{ background: "rgba(239,68,68,0.12)", color: "var(--s-danger)" }}>
            <Icon.Alert size={13} />
          </div>
          <div>
            <p className="text-xs font-semibold" style={{ color: "var(--s-danger)" }}>Ova akcija se ne može poništiti</p>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--s-danger-muted)" }}>
              Unesi svoju trenutnu lozinku da potvrdiš deaktivaciju naloga.
            </p>
          </div>
        </div>
        <input
          ref={deactRef} type="password" value={deactPw}
          onChange={e => setDeactPw(e.target.value)} onKeyDown={e => e.key === "Enter" && handleDeactivate()}
          placeholder="Trenutna lozinka"
          className="block w-full px-3 py-2 rounded-lg text-sm"
          style={{ background: "var(--s-input)", border: "1px solid var(--s-danger-border)", color: "var(--s-text)", outline: "none" }}
          onFocus={e => { e.currentTarget.style.boxShadow = "0 0 0 3px rgba(239,68,68,0.2)"; }}
          onBlur={e => { e.currentTarget.style.boxShadow = "none"; }}
        />
        {deactErr && <ErrBanner msg={deactErr} />}
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth icon={<Icon.X size={13} />} onClick={onCancel}>
            Otkaži
          </Button>
          <Button variant="danger" fullWidth loading={deactLoading} icon={<Icon.Ban size={13} />} onClick={handleDeactivate}>
            Potvrdi deaktivaciju
          </Button>
        </div>
      </div>
    );
}