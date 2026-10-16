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
    <div className="mx-auto max-w-xl">
      <div className="text-center">
        <h4 className="mb-1 text-lg font-bold text-txt-1">{t("login.totpSetup.verifyTitle")}</h4>
        <p className="text-sm leading-relaxed text-txt-2">{t("login.totpSetup.verifyDesc")}</p>
      </div>
      <div className="mt-5"><FormError message={error} /></div>
      <div className="mt-5 grid grid-cols-6 gap-2 sm:gap-2.5">
        {digits.map((digit, i) => (
          <div key={i}>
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
              className={`h-13 w-full rounded-xl border bg-ink-100/60 text-center font-mono text-xl font-bold text-txt-1 outline-none transition-[border-color,background-color,box-shadow] duration-200 focus:border-txt-1 focus:ring-2 focus:ring-txt-1/10 motion-reduce:transition-none ${
                digit ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1" : "border-border-hi"
              }`}
            />
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" className="w-full sm:w-auto sm:min-w-32" icon={<ArrowLeft size={16} />} onClick={onBack}>
          {t("login.totpSetup.back")}
        </Button>
        <Button
          variant="primary"
          className="w-full sm:w-auto sm:min-w-40"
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
