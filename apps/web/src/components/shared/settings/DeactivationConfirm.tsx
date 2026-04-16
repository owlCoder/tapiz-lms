import { useState, useEffect, useRef } from "react";
import apiClient from "../../../services/apiClient";
import { Button } from "../../ui/forms/Button";
import { ErrBanner } from "./SettingsSection";
import { X } from "../../icons";
import { Alert } from '../../icons/FeedbackIcons';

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
    <div className="mt-1.5 rounded-xl p-4 space-y-3 animate-fade-in-up bg-red-50 border border-red-200">
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-red-100 text-red-600">
          <Alert size={14} />
        </div>
        <div>
          <p className="text-xs font-semibold text-red-700">Ova akcija se ne može poništiti</p>
          <p className="text-xs mt-0.5 leading-relaxed text-gray-700">
            Unesite trenutnu lozinku da potvrdite deaktivaciju naloga.
          </p>
        </div>
      </div>

      <input
        ref={deactRef}
        type="password"
        value={deactPw}
        onChange={(e) => setDeactPw(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleDeactivate()}
        placeholder="Trenutna lozinka"
        className="input-field focus:ring-red-500 focus:border-red-500"
      />

      {deactErr && <ErrBanner msg={deactErr} />}

      <div className="flex gap-2">
        <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onCancel}>
          Odustani
        </Button>
        <Button variant="danger" fullWidth loading={deactLoading} icon={<Alert size={14} />} onClick={handleDeactivate}>
          Deaktivacija
        </Button>
      </div>
    </div>
  );
}