// Form for changing the current user's password.
import { useState } from "react";
import { authService } from "../../../services/authService";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SInput } from "./shared/SInput";
import { ErrBanner } from "./shared/ErrBanner";
import { X, Check, LockIcon } from "../../../shared/components/icons";
import { useNamespace } from "../../../i18n/useNamespace";

interface PasswordFormProps {
  onBack: () => void;
  isAssistant: boolean;
}

export function PasswordChangeForm({ onBack, isAssistant }: PasswordFormProps) {
  const { t } = useNamespace('settings');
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
    if (pwNew.length < 6) { setPwError(t("password.errors.minLength")); return; }
    if (pwNew !== pwConfirm) { setPwError(t("password.errors.noMatch")); return; }
    setPwLoading(true);
    try {
      if (isAssistant) await authService.changePasswordAssistant(pwCurrent, pwNew);
      else await authService.changePassword(pwCurrent, pwNew);
      onBack();
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setPwError(ax.response?.data?.message ?? t("password.errors.changeError"));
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
            {t("password.title")}
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
            {t("password.description")}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SInput label={t("password.currentPassword")} type="password" value={pwCurrent} onChange={setPwCurrent} placeholder="••••••••" disabled={pwLoading} />
        <SInput label={t("password.newPassword")} type="password" value={pwNew} onChange={setPwNew} placeholder={t("password.minChars")} disabled={pwLoading} />
        <SInput label={t("password.confirmPassword")} type="password" value={pwConfirm} onChange={setPwConfirm} placeholder="••••••••" disabled={pwLoading} />
        {pwError && <ErrBanner msg={pwError} />}
        <div className="flex gap-2 pt-1">
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => { resetPwForm(); onBack(); }}>
            {t("common.cancel")}
          </Button>
          <Button variant="primary" fullWidth loading={pwLoading} icon={<Check size={14} />} onClick={handlePasswordSave}>
            {t("password.title")}
          </Button>
        </div>
      </div>
    </div>
  );
}
