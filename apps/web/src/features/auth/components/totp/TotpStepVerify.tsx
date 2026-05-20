import { useRef, useEffect } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Alert, ArrowLeft, Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";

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
        <h2 className="text-lg font-bold text-gray-900 mb-1">Potvrdite kod</h2>
        <p className="text-sm text-gray-500">Unesite 6-cifreni kod iz vaše autentifikator aplikacije.</p>
      </div>
      {error && (
        <div className="flex items-start bg-red-50 border border-red-200 gap-2 px-4 py-3 rounded-xl text-sm text-red-700">
          <Alert size={14} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}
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
              className="w-full text-center text-xl font-bold rounded-xl outline-none transition-all duration-200"
              style={{
                height: "54px",
                fontFamily: "'Courier New', monospace",
                background: digit ? "hsl(var(--primary-50))" : "#f9fafb",
                border: digit ? "2px solid hsl(var(--primary-400))" : "2px solid #e5e7eb",
                color: digit ? "hsl(var(--primary-700))" : "#9ca3af",
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" className="w-1/2 sm:w-auto" icon={<ArrowLeft size={16} />} onClick={onBack}>
          Nazad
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