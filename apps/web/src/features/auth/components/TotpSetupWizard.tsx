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
    // Intentional prop-to-state synchronization: recovery codes arrive asynchronously after verification.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- advance the wizard when async recovery codes arrive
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
    <div className="@container mx-auto w-full max-w-4xl">
      <ol className="mb-6 flex gap-2 rounded-2xl border border-border/70 bg-ink-100/45 p-2" aria-label={t("login.totpSetup.progressLabel")}>
        {STEPS.map((s, i) => (
          <li key={s.id} aria-current={i === stepIndex ? "step" : undefined} className={`flex min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 transition-colors duration-200 motion-reduce:transition-none @lg:flex-1 ${
            i === stepIndex ? "flex-1 bg-ink-000 text-txt-1 shadow-sm" : "text-txt-3"
          }`}>
            <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${
              i < stepIndex ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)"
              : i === stepIndex ? "bg-(--tapiz-bg-surface-muted) text-txt-2"
              : "bg-ink-100 text-txt-3"
            }`}>
              {i < stepIndex ? <Check size={12} /> : i + 1}
            </span>
            <span className={`truncate text-xs font-semibold @lg:block ${i === stepIndex ? "" : "sr-only @lg:not-sr-only"}`}>{s.label}</span>
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-border/70 bg-ink-000/35 p-4 sm:p-6">
      {step === "scan" ? (
        <TotpStepScan otpauthUrl={otpauthUrl} secret={secret} onNext={() => setStep("verify")} onCancel={onCancel} />
      ) : null}
      {step === "verify" ? (
        <TotpStepVerify
          digits={digits} loading={loading} error={error}
          onDigit={handleDigit} onKeyDown={handleKeyDown}
          onConfirm={() => onConfirm(digits.join(""))}
          onBack={() => setStep("scan")}
        />
      ) : null}
      {step === "recovery" && recoveryCodes ? (
        <TotpStepRecovery recoveryCodes={recoveryCodes} onDone={onDone} />
      ) : null}
      </div>
    </div>
  );
}
