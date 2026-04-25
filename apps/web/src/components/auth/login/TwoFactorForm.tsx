// components/auth/TwoFactorForm.tsx
import { useState, useRef, useEffect, KeyboardEvent, ClipboardEvent } from "react";
import { Check, Alert, ArrowLeft, Shield } from "../../icons";
import { Button } from "../../ui/forms/Button";

interface TwoFactorFormProps {
  email: string;
  loading: boolean;
  error: string;
  shake: boolean;
  onSubmit: (code: string) => void;
  onBack: () => void;
  onErrorClear: () => void;
}

export default function TwoFactorForm({
  email,
  loading,
  error,
  shake,
  onSubmit,
  onBack,
  onErrorClear,
}: TwoFactorFormProps) {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    onErrorClear();

    const next = [...digits];
    next[index] = value;
    setDigits(next);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const code = next.join("");
    if (code.length === 6 && !next.includes("")) {
      onSubmit(code);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === "ArrowLeft" && index > 0) inputRefs.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < 5) inputRefs.current[index + 1]?.focus();
    if (e.key === "Enter") {
      const code = digits.join("");
      if (code.length === 6) onSubmit(code);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = Array(6).fill("");
    pasted.split("").forEach((ch, i) => (next[i] = ch));
    setDigits(next);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
    if (pasted.length === 6) onSubmit(pasted);
  };

  const filled = digits.filter(Boolean).length;
  const progress = (filled / 6) * 100;

  return (
    <div className="w-full max-w-sm mx-auto" style={{ animation: "fadeInUp 0.35s ease both" }}>

      {/* Header */}
      <div className="mb-8">
        {/* Icon badge */}
        <div className="relative inline-flex mb-2 -ml-1">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center justify-items-center text-primary-600 bg-primary-50">
            <Shield size={24} />
          </div>
          {/* Pulse ring */}
          <span className="absolute inset-0 rounded-2xl animate-ping opacity-20"
            style={{ background: "hsl(var(--primary-400))", animationDuration: "2s" }} />
        </div>

        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dvofaktorska verifikacija</h1>
        <p className="text-gray-400 mt-1.5 text-sm leading-relaxed">
          Kod smo poslali na{" "}
          <span className="font-semibold text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded-md text-xs font-mono">
            {email}
          </span>
          . Važi <span className="text-gray-500 font-medium">15 minuta</span>.
        </p>
      </div>

      <div style={shake ? { animation: "shake 0.45s ease both" } : undefined}>
        {/* Error */}
        {error && (
          <div
            className="mb-5 flex items-start bg-red-100 border-red-300 gap-2.5 px-4 py-3 rounded-xl text-sm text-red-700"
            style={{
              animation: "scaleIn 0.2s ease both",
            }}
          >
            <div className="pt-0.5 shrink-0"><Alert size={15} /></div>
            {error}
          </div>
        )}

        {/* OTP Input grid */}
        <div className="mb-2">
          <p className="text-sm font-medium text-gray-700 mb-3">Unesite 6-cifreni kod</p>
          <div className="flex gap-2.5 justify-between">
            {digits.map((digit, i) => (
              <div key={i} className="relative flex-1">
                <input
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onPaste={i === 0 ? handlePaste : undefined}
                  onFocus={(e) => e.target.select()}
                  className="w-full text-center text-xl font-bold rounded-xl outline-none transition-all duration-200"
                  style={{
                    height: "56px",
                    fontFamily: "'Courier New', monospace",
                    letterSpacing: "0.05em",
                    background: digit ? "hsl(var(--primary-50))" : "#f9fafb",
                    border: digit
                      ? "2px solid hsl(var(--primary-400))"
                      : "2px solid #e5e7eb",
                    color: digit ? "hsl(var(--primary-700))" : "#9ca3af",
                    boxShadow: digit
                      ? "0 0 0 4px hsla(var(--primary-400), 0.1)"
                      : "none",
                    caretColor: "hsl(var(--primary-500))",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Progress indicator */}
          <div className="mt-3 h-1 w-full rounded-full overflow-hidden bg-primary-500">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out bg-primary-800"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
          <p className="text-[11px] text-gray-400 mt-1.5 text-right">{filled}/6 cifara</p>
        </div>

        {/* Submit */}
        <div className="mt-5 space-y-3">
          <Button
            variant="primary"
            fullWidth
            size="lg"
            onClick={() => onSubmit(digits.join(""))}
            loading={loading}
            icon={<Check size={15} />}
          >
            {loading ? "Proveravanje..." : "Potvrdi kod"}
          </Button>

          <button
            type="button"
            onClick={onBack}
            className="w-full flex items-center justify-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 transition-colors py-2 rounded-lg hover:bg-gray-50"
          >
            <ArrowLeft size={14} />
            Nazad na prijavu
          </button>
        </div>
      </div>

      {/* Help text */}
      <p className="mt-6 text-xs text-center text-gray-400 leading-relaxed">
        Nije stigao kod?{" "}
        <button onClick={onBack} className="text-primary-600 hover:underline font-medium">
          Pošalji ponovo
        </button>{" "}
        ili kontaktirajte administratora.
      </p>
    </div>
  );
}