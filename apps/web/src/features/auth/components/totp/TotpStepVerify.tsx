import { useRef, useEffect } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ArrowLeft, Check } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

interface Props {
  digits: string[];
  loading: boolean;
  error: string;
  onDigit: (i: number, value: string) => void;
  onKeyDown: (i: number, e: React.KeyboardEvent) => void;
  onConfirm: () => void;
  onBack: () => void;
}

export function TotpStepVerify({ digits, loading, error, onDigit, onKeyDown, onConfirm, onBack }: Props) {
  const { t } = useNamespace("auth");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Auto-focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleInputChange = (index: number, value: string) => {
    // Only allow a single digit (0-9)
    const sanitized = value.replace(/[^0-9]/g, "").slice(0, 1);
    if (sanitized !== digits[index]) {
      onDigit(index, sanitized);
      // If we entered a digit and it's not the last input, move to next
      if (sanitized && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    // Let parent handle other keys (e.g., Enter for confirm)
    onKeyDown(index, e);
    // Move to previous on backspace if current input is empty
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-txt-1 mb-1">{t("login.totpSetup.verifyTitle")}</h2>
        <p className="text-sm text-txt-2">{t("login.totpSetup.verifyDesc")}</p>
      </div>
      <FormError message={error} />
      <div className="flex gap-2.5 justify-between">
        {digits.map((digit, i) => (
          <div key={i} className="flex-1">
            <input
              ref={(el) => { inputRefs.current[i] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              autoFocus={i === 0}
              onChange={(e) => handleInputChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
              className="w-full text-center text-xl font-bold rounded-xl font-mono outline-none transition-all duration-200"
              style={{
                height: "54px",
                background: digit ? "color-mix(in srgb, var(--color-primary-300) 8%, transparent)" : "var(--color-ink-200)",
                border: digit ? "2px solid var(--color-primary-300)" : "2px solid var(--color-border)",
                color: digit ? "var(--color-primary-300)" : "var(--color-txt-4)",
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" className="w-1/2 sm:w-auto" icon={<ArrowLeft size={16} />} onClick={onBack}>
          {t("login.totpSetup.back")}
        </Button>
        <Button
          variant="primary"
          className="w-1/2 sm:w-auto"
          loading={loading}
          icon={<Check size={16} />}
          onClick={onConfirm}
          disabled={digits.filter(Boolean).length < 6}
        >
          {loading ? t("login.totpSetup.verifying") : t("login.totpSetup.confirmCode")}
        </Button>
      </div>
    </div>
  );
}
