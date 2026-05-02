// Step 2: Enter the 6-digit TOTP code to confirm setup.
import { useRef } from "react";
import { Alert, ArrowLeft, Check } from "../../icons";
import { Button } from "../../ui/forms/Button";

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
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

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
              type="text" inputMode="numeric" maxLength={1} value={digit}
              autoFocus={i === 0}
              onChange={(e) => onDigit(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onFocus={(e) => e.target.select()}
              className="w-full text-center text-xl font-bold rounded-xl outline-none transition-all duration-200"
              style={{
                height: "54px", fontFamily: "'Courier New', monospace",
                background: digit ? "hsl(var(--primary-50))" : "#f9fafb",
                border: digit ? "2px solid hsl(var(--primary-400))" : "2px solid #e5e7eb",
                color: digit ? "hsl(var(--primary-700))" : "#9ca3af",
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" className="w-1/2 sm:w-auto" icon={<ArrowLeft size={16} />} onClick={onBack}>Nazad</Button>
        <Button variant="primary" className="w-1/2 sm:w-auto" loading={loading} icon={<Check size={16} />}
          onClick={onConfirm} disabled={digits.filter(Boolean).length < 6}>
          {loading ? "Verifikacija..." : "Potvrda koda"}
        </Button>
      </div>
    </div>
  );
}
