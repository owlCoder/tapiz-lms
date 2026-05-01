import { useState, useEffect, useRef } from "react";
import QRCode from "qrcode-generator";
import { Check, Alert, Shield, X, ArrowRight, ArrowLeft } from "../icons";
import { Button } from "../ui/forms/Button";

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
  const [step, setStep] = useState<Step>("scan");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Generate QR code using qrcode-generator
  useEffect(() => {
    if (!otpauthUrl) return;
    let cancelled = false;

    try {
      const qr = QRCode(0, 'M');
      qr.addData(otpauthUrl);
      qr.make();

      const cellSize = 4;
      const margin = cellSize * 2;
      const size = qr.getModuleCount() * cellSize + margin * 2;

      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#000000';

      for (let row = 0; row < qr.getModuleCount(); row++) {
        for (let col = 0; col < qr.getModuleCount(); col++) {
          if (qr.isDark(row, col)) {
            ctx.fillRect(
              margin + col * cellSize,
              margin + row * cellSize,
              cellSize,
              cellSize
            );
          }
        }
      }

      if (!cancelled) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setQrDataUrl(canvas.toDataURL());
        setQrError(false);
      }
    } catch (err) {
      console.error("QR generation failed:", err);
      if (!cancelled) {
        setQrError(true);
      }
    }

    return () => { cancelled = true; };
  }, [otpauthUrl]);

  // Auto‑advance to recovery codes when they are provided
  useEffect(() => {
    if (recoveryCodes?.length && step === "verify") {
      // This intentional state transition moves the wizard forward
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep("recovery");
    }
  }, [recoveryCodes, step]);

  const handleDigit = (i: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    onErrorClear();
    const next = [...digits];
    next[i] = value;
    setDigits(next);
    if (value && i < 5) inputRefs.current[i + 1]?.focus();
    const code = next.join("");
    if (code.length === 6 && !next.includes("")) onConfirm(code);
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) inputRefs.current[i - 1]?.focus();
    if (e.key === "Enter") { const c = digits.join(""); if (c.length === 6) onConfirm(c); }
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secret).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  };

  const copyRecoveryCodes = () => {
    if (!recoveryCodes) return;
    navigator.clipboard.writeText(recoveryCodes.join("\n")).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  };

  const steps: { id: Step; label: string }[] = [
    { id: "scan", label: "Skeniranje" },
    { id: "verify", label: "Verifikacija" },
    { id: "recovery", label: "Recovery kodovi" },
  ];
  const stepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Step bar */}
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center gap-2 flex-1 last:flex-none">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${i < stepIndex ? "bg-primary-500 text-white" : i === stepIndex ? "bg-primary-100 text-primary-700 ring-2 ring-primary-400" : "bg-gray-100 text-gray-400"}`}>
              {i < stepIndex ? <Check size={12} /> : i + 1}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${i === stepIndex ? "text-gray-800" : "text-gray-400"}`}>{s.label}</span>
            {i < steps.length - 1 && <div className="h-px flex-1 bg-gray-200 hidden sm:block" />}
          </div>
        ))}
      </div>

      {/* Step 1: Scan QR */}
      {step === "scan" && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield size={18} className="text-primary-600" />
              <h2 className="text-lg font-bold text-gray-900">Skenirajte QR kod</h2>
            </div>
            <p className="text-sm text-gray-500">Otvorite <strong>Google Authenticator</strong>, <strong>Authy</strong> ili drugu Auth aplikaciju i skenirajte QR kod ispod:</p>
          </div>
          <div className="flex justify-center">
            <div className="p-4 bg-white rounded-2xl shadow-md border border-gray-100">
              {qrDataUrl && !qrError ? (
                <img src={qrDataUrl} alt="QR kod za 2FA" className="w-48 h-48 rounded-lg" />
              ) : (
                <div className="w-48 h-48 bg-gray-100 rounded-xl animate-pulse" />
              )}
            </div>
          </div>
          <div className="text-sm">
            <p className="text-gray-500 pl-1 hover:text-gray-700 select-none">Ne možete skenirati QR kod? Unesite kod ručno u auth aplikaciju:</p>
            <div className="mt-3 p-3 bg-gray-50 rounded-xl flex items-center gap-2">
              <code className="flex-1 font-mono text-xs text-gray-700 break-all">{secret}</code>
              <button onClick={copySecret} className="shrink-0 p-1.5 rounded-lg hover:bg-gray-200 transition-colors" title="Kopiraj">
                {copied ? <Check size={14} className="text-green-600" /> : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                  </svg>
                )}
              </button>
            </div>
            <p className="text-xs text-emerald-600 pl-1 mt-2">U aplikaciji odaberite "Ručni unos" i unesite kod. Tip: Time-based (TOTP).</p>
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="primary" className="w-1/2 sm:w-auto" icon={<ArrowRight size={16} />} onClick={() => setStep("verify")}>Sledeći korak</Button>
            <Button variant="secondary" className="w-1/2 sm:w-auto" icon={<X size={16} />} onClick={onCancel}>Odustani</Button>
          </div>
        </div>
      )}

      {/* Step 2: Verify */}
      {step === "verify" && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">Potvrdite kod</h2>
            <p className="text-sm text-gray-500">Unesite 6-cifreni kod iz vaše autentifikator aplikacije da biste potvrdili podešavanje.</p>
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
                  onChange={(e) => handleDigit(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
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
            <Button variant="secondary"  className="w-1/2 sm:w-auto" icon={<ArrowLeft size={16} />}  onClick={() => setStep("scan")}>Nazad</Button>
            <Button variant="primary" className="w-1/2 sm:w-auto" loading={loading} icon={<Check size={16} />}
              onClick={() => onConfirm(digits.join(""))} disabled={digits.filter(Boolean).length < 6}>
              {loading ? "Verifikacija..." : "Potvrda koda"}
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Recovery codes */}
      {step === "recovery" && recoveryCodes && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-lg font-bold text-gray-900">Sačuvajte kodove za vraćanje pristupa</h2>
            </div>
            <p className="text-sm text-gray-500">Ovi kodovi su prikazani <strong>samo jednom</strong>. Svaki se može koristiti jednom ako ne možete pristupiti aplikaciji.</p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
            <div className="grid grid-cols-2 gap-2">
              {recoveryCodes.map((code) => (
                <code key={code} className="font-mono text-sm text-gray-800 bg-white px-3 py-2 rounded-lg border border-gray-200 text-center tracking-widest">{code}</code>
              ))}
            </div>
          </div>
          <button onClick={copyRecoveryCodes} className="flex items-center justify-center gap-2 w-full text-sm text-primary-600 hover:text-primary-800 py-2 rounded-xl hover:bg-primary-50 transition-colors">
            {copied ? <Check size={14} className="text-emerald-600" /> : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
            )}
            {copied ? "Kopirano!" : "Kopiranje kodova"}
          </button>
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
            Ovi kodovi se ne mogu ponovo prikazati. Ako ih izgubite i izgubite pristup aplikaciji, nećete moći da se prijavite.
          </div>
          <Button variant="primary" fullWidth onClick={onDone} icon={<Check size={14} />}>Autentifikator aplikacija je sada aktivna</Button>
        </div>
      )}
    </div>
  );
}