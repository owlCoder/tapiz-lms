import { useNamespace } from '../../../../i18n/useNamespace';
import { useState, useRef, useEffect, KeyboardEvent, ClipboardEvent } from "react";

import { Check, ArrowLeft, Shield } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";

type TwoFaMode = "otp" | "recovery";

interface TwoFactorFormProps {
  email: string;
  method?: "email" | "totp";
  loading: boolean;
  error: string;
  shake: boolean;
  onSubmit: (code: string) => void;
  onBack: () => void;
  onErrorClear: () => void;
}

export default function TwoFactorForm({ email, method = "email", loading, error, shake, onSubmit, onBack, onErrorClear }: TwoFactorFormProps) {
  const { t } = useNamespace('auth');
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [mode, setMode] = useState<TwoFaMode>("otp");
  const [recoveryCode, setRecoveryCode] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { if (mode === "otp") inputRefs.current[0]?.focus(); }, [mode]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    onErrorClear();
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
    const code = next.join("");
    if (code.length === 6 && !next.includes("")) onSubmit(code);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) inputRefs.current[index - 1]?.focus();
    if (e.key === "ArrowLeft" && index > 0) inputRefs.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < 5) inputRefs.current[index + 1]?.focus();
    if (e.key === "Enter") { const code = digits.join(""); if (code.length === 6) onSubmit(code); }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = Array(6).fill("");
    pasted.split("").forEach((ch, i) => (next[i] = ch));
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
    if (pasted.length === 6) onSubmit(pasted);
  };

  const filled = digits.filter(Boolean).length;
  const progress = (filled / 6) * 100;

  if (mode === "recovery") {
    return (
      <div className="w-full max-w-sm mx-auto" style={{ animation: "fadeInUp 0.3s ease both" }}>
        <div className="mb-6">
          <button onClick={() => { setMode("otp"); onErrorClear(); setRecoveryCode(""); }}
            className="flex items-center gap-1.5 text-sm text-txt-3 hover:text-txt-1 mb-4 transition-colors">
            <ArrowLeft size={14} /> {t("login.twoFactor.recovery.backToVerify")}
          </button>
          <div className="mb-3">
            <Shield size={28} className="text-signal-400" />
          </div>
          <h1 className="text-xl font-bold text-txt-1">{t("login.twoFactor.recovery.title")}</h1>
          <p className="text-txt-3 mt-1 text-sm">{t("login.twoFactor.recovery.description")}</p>
        </div>
        <FormError message={error} className="mb-4" />
        <div className="mb-4">
          <label className="text-sm font-medium text-txt-1 mb-2 block">{t("login.twoFactor.recovery.label")}</label>
          <input autoFocus className="font-semibold input-field text-center text-lg"
            placeholder="A3F2C1B4E7" value={recoveryCode} maxLength={10}
            onChange={(e) => { onErrorClear(); setRecoveryCode(e.target.value.toUpperCase()); }}
            onKeyDown={(e) => { if (e.key === "Enter" && recoveryCode.length > 0) onSubmit(recoveryCode); }} />
        </div>
        <Button variant="primary" fullWidth size="lg" onClick={() => onSubmit(recoveryCode)}
          loading={loading} disabled={!recoveryCode.trim()} icon={<Check size={15} />}>
          {t("login.twoFactor.recovery.confirm")}
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto" style={{ animation: "fadeInUp 0.35s ease both" }}>
      <div className="mb-8">
        <div className="relative inline-flex mb-2 -ml-1">
          <Shield size={28} className="text-primary-300" />
        </div>
        <h1 className="text-2xl font-bold text-txt-1 tracking-tight">{t("login.twoFactor.title")}</h1>
        <p className="text-txt-3 mt-1.5 text-sm leading-relaxed">
          {method === "totp" ? (
            <>{t("login.twoFactor.totpDesc")}{" "}
              <span className="font-semibold text-txt-2 bg-ink-100 px-1.5 py-0.5 rounded-md text-xs">{email}</span>.</>
          ) : (
            <>{t("login.twoFactor.emailDesc")}{" "}
              <span className="font-semibold text-txt-2 bg-ink-100 px-1.5 py-0.5 rounded-md text-xs">{email}</span>
              . {t("login.twoFactor.validFor")}.</>
          )}
        </p>
      </div>

      <div style={shake ? { animation: "shake 0.45s ease both" } : undefined}>
        <FormError message={error} className="mb-5" />
        <div className="mb-2">
          <p className="text-sm font-medium text-txt-1 mb-3">{t("login.twoFactor.enterCode")}</p>
          <div className="flex gap-2.5 justify-between">
            {digits.map((digit, i) => (
              <div key={i} className="relative flex-1">
                <input ref={(el) => { inputRefs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1} value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={i === 0 ? handlePaste : undefined}
                  onFocus={(e) => e.target.select()}
                  className="w-full text-center text-xl font-bold rounded-xl font-mono outline-none transition-all duration-200"
                  style={{
                    height: "56px", letterSpacing: "0.05em",
                    background: digit ? "color-mix(in srgb, var(--color-primary-300) 8%, transparent)" : "var(--color-ink-200)",
                    border: digit ? "2px solid var(--color-primary-300)" : "2px solid var(--color-border)",
                    color: digit ? "var(--color-primary-300)" : "var(--color-txt-4)",
                    boxShadow: digit ? "0 0 0 4px color-mix(in srgb, var(--color-primary-300) 12%, transparent)" : "none",
                    caretColor: "var(--color-primary-300)",
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 h-1 w-full rounded-full overflow-hidden bg-primary-500">
            <div className="h-full rounded-full transition-all duration-300 ease-out bg-primary-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-[11px] text-txt-3 mt-1.5 text-right">{filled}/6 {t("login.twoFactor.digits")}</p>
        </div>

        <div className="mt-5 space-y-3">
          <Button variant="primary" fullWidth size="lg" onClick={() => onSubmit(digits.join(""))} loading={loading} icon={<Check size={15} />}>
            {loading ? t("login.twoFactor.verifying") : t("login.twoFactor.confirmCode")}
          </Button>
          <button type="button" onClick={onBack} className="w-full flex items-center justify-center gap-1.5 text-sm text-txt-3 hover:text-txt-1 transition-colors py-2 rounded-lg hover:bg-ink-100">
            <ArrowLeft size={14} /> {t("login.twoFactor.backToLogin")}
          </button>
        </div>
      </div>

      <div className="mt-6 text-xs text-center text-txt-3 leading-relaxed">
        {method === "totp" ? (
          <p>{t("login.twoFactor.noAppAccess")}{" "}
            <button onClick={() => { setMode("recovery"); onErrorClear(); }} className="text-primary-300 hover:underline font-medium transition-colors">
              {t("login.twoFactor.useRecovery")}
            </button>
          </p>
        ) : (
          <p>{t("login.twoFactor.codeNotArrived")}{" "}
            <button onClick={onBack} className="text-primary-300 hover:underline font-medium transition-colors">{t("login.twoFactor.resend")}</button>{" "}
            {t("login.twoFactor.contactAdmin")}
          </p>
        )}
      </div>
    </div>
  );
}

