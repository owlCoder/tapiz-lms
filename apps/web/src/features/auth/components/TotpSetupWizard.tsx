// Multi-step TOTP setup wizard: scan ? verify ? recovery codes.
import { useState, useEffect } from "react";
import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { TotpStepScan } from "./totp/TotpStepScan";
import { TotpStepVerify } from "./totp/TotpStepVerify";
import { TotpStepRecovery } from "./totp/TotpStepRecovery";

type Step = "scan" | "verify" | "recovery";

interface Props {
  otpauthUrl: string;
  secret: string;
  recoveryCodes?: string[];
  loading: boolean;
  error: string;
  onConfirm: (code: string) => void;
  onErrorClear: () => void;
  onDone: () => void;
  onCancel: () => void;
}

export default function TotpSetupWizard({
  otpauthUrl, secret, recoveryCodes, loading, error,
  onConfirm, onErrorClear, onDone, onCancel,
}: Props) {
  const { t } = useNamespace("auth");
  const STEPS: { id: Step; label: string }[] = [
    { id: "scan", label: t("login.totpSetup.stepScan") },
    { id: "verify", label: t("login.totpSetup.stepVerify") },
    { id: "recovery", label: t("login.totpSetup.stepRecovery") },
  ];
  const [step, setStep] = useState<Step>("scan");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));

  // Auto-advance to recovery when codes are provided after verify
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (recoveryCodes?.length && step === "verify") setStep("recovery");
  }, [recoveryCodes, step]);

  const handleDigit = (i: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    onErrorClear();
    const next = [...digits];
    next[i] = value;
    setDigits(next);
    const code = next.join("");
    if (code.length === 6 && !next.includes("")) onConfirm(code);
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      const inputs = document.querySelectorAll<HTMLInputElement>("[data-totp-input]");
      inputs[i - 1]?.focus();
    }
    if (e.key === "Enter") { const c = digits.join(""); if (c.length === 6) onConfirm(c); }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Step bar */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center gap-2 flex-1 last:flex-none">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
              i < stepIndex ? "bg-primary-500 text-white"
              : i === stepIndex ? "bg-primary-300/15 text-primary-300 ring-2 ring-primary-400"
              : "bg-ink-100 text-txt-3"
            }`}>
              {i < stepIndex ? <Check size={12} /> : i + 1}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${i === stepIndex ? "text-txt-1" : "text-txt-3"}`}>{s.label}</span>
            {i < STEPS.length - 1 && <div className="h-px flex-1 bg-ink-200 hidden sm:block" />}
          </div>
        ))}
      </div>

      {step === "scan" && (
        <TotpStepScan otpauthUrl={otpauthUrl} secret={secret} onNext={() => setStep("verify")} onCancel={onCancel} />
      )}
      {step === "verify" && (
        <TotpStepVerify
          digits={digits} loading={loading} error={error}
          onDigit={handleDigit} onKeyDown={handleKeyDown}
          onConfirm={() => onConfirm(digits.join(""))}
          onBack={() => setStep("scan")}
        />
      )}
      {step === "recovery" && recoveryCodes && (
        <TotpStepRecovery recoveryCodes={recoveryCodes} onDone={onDone} />
      )}
    </div>
  );
}

