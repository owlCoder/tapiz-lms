import { useNamespace } from '../../../../i18n/useNamespace';
import { useState, useRef, useEffect, KeyboardEvent, ClipboardEvent } from "react";

import { Check, ArrowLeft, Key, Shield } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { AuthField } from "../layout/AuthField";
import { AuthHeading } from "../layout/AuthHeading";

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

  if (mode === "recovery") {
    return (
      <div className="animate-fade-in-up">
        <AuthHeading icon={<Key size={22} />} title={t("login.twoFactor.recovery.title")} subtitle={t("login.twoFactor.recovery.description")} />
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (recoveryCode.trim()) onSubmit(recoveryCode);
          }}
        >
          <FormError message={error} />
          <AuthField id="recovery-code" label={t("login.twoFactor.recovery.label")} icon={<Key size={18} />}>
            <input id="recovery-code" autoFocus className="input-field font-mono font-semibold" placeholder="A3F2C1B4E7" value={recoveryCode} maxLength={10}
              onChange={(e) => { onErrorClear(); setRecoveryCode(e.target.value.toUpperCase()); }} />
          </AuthField>
          <Button type="submit" variant="primary" fullWidth size="lg" loading={loading} disabled={!recoveryCode.trim()} icon={<Check size={16} />}>
            {t("login.twoFactor.recovery.confirm")}
          </Button>
        </form>
        <p className="auth-switch">
          <button type="button" className="auth-textlink cursor-pointer" onClick={() => { setMode("otp"); onErrorClear(); setRecoveryCode(""); }}>
            <ArrowLeft size={15} />{t("login.twoFactor.recovery.backToVerify")}
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up">
      <AuthHeading
        icon={<Shield size={22} />}
        title={t("login.twoFactor.title")}
        subtitle={
          <>
            {method === "totp" ? t("login.twoFactor.totpDesc") : t("login.twoFactor.emailDesc")}{" "}
            <span className="font-semibold text-txt-1">{email}</span>.
            {method === "email" && <> {t("login.twoFactor.validFor")}.</>}
          </>
        }
      />

      <div className={`space-y-4 ${shake ? "login-shake" : ""}`}>
        <FormError message={error} />
        <fieldset>
          <legend className="auth-label">{t("login.twoFactor.enterCode")}</legend>
          <div className="auth-digits">
            {digits.map((digit, i) => (
              <input key={i} ref={(el) => { inputRefs.current[i] = el; }} type="text" inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1} value={digit}
                aria-label={`${t("login.twoFactor.enterCode")} ${i + 1}/6`}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={i === 0 ? handlePaste : undefined}
                onFocus={(e) => e.target.select()}
                className={digit ? "is-filled" : ""}
              />
            ))}
          </div>
        </fieldset>

        <Button variant="primary" fullWidth size="lg" onClick={() => onSubmit(digits.join(""))} loading={loading} icon={<Check size={16} />}>
          {loading ? t("login.twoFactor.verifying") : t("login.twoFactor.confirmCode")}
        </Button>
      </div>

      <p className="auth-switch">
        {method === "totp" ? (
          <>
            {t("login.twoFactor.noAppAccess")}
            <button type="button" onClick={() => { setMode("recovery"); onErrorClear(); }} className="auth-textlink cursor-pointer">
              <Key size={15} />{t("login.twoFactor.useRecovery")}
            </button>
          </>
        ) : (
          <>
            {t("login.twoFactor.codeNotArrived")}
            <button type="button" onClick={onBack} className="auth-textlink cursor-pointer">{t("login.twoFactor.resend")}</button>
            {t("login.twoFactor.contactAdmin")}
          </>
        )}
      </p>
      <p className="mt-3 text-center">
        <button type="button" onClick={onBack} className="auth-textlink cursor-pointer">
          <ArrowLeft size={15} />{t("login.twoFactor.backToLogin")}
        </button>
      </p>
    </div>
  );
}
