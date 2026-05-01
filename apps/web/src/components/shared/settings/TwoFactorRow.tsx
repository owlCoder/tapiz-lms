// Row for 2FA settings: toggle email OTP or set up TOTP authenticator app.
import { useState, useEffect } from "react";
import { authService } from "../../../services/authService";
import { SRow, ErrBanner } from "./SettingsSection";
import { CheckCircle, Shield, FingerprintIcon, TwoFAIcon } from "../../icons";
import TotpSetupWizard from "../../auth/TotpSetupWizard";
import { Button } from "../../ui/forms/Button";

type View = "row" | "totp-setup";

export function TwoFactorRow() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [method, setMethod] = useState<"email" | "totp">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("row");

  // TOTP setup state
  const [otpauthUrl, setOtpauthUrl] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [totpRecoveryCodes, setTotpRecoveryCodes] = useState<string[]>([]);
  const [totpError, setTotpError] = useState("");
  const [totpLoading, setTotpLoading] = useState(false);

  useEffect(() => {
    authService.get2FAStatus()
      .then((r) => { setEnabled(r.data.enabled); setMethod(r.data.method ?? "email"); })
      .catch(() => setEnabled(false));
  }, []);

  // Toggle email OTP on/off
  const toggleEmailOTP = async () => {
    if (enabled === null || loading) return;
    setLoading(true);
    setError(null);
    try {
      await authService.toggle2FA(!enabled, "email");
      setEnabled((prev) => (prev !== null ? !prev : prev));
      setMethod("email");
    } catch {
      setError("Greška pri promeni podešavanja");
    } finally { setLoading(false); }
  };

  // Start TOTP setup wizard
  const startTotpSetup = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authService.initTotpSetup();
      setOtpauthUrl(res.data.otpauthUrl);
      setTotpSecret(res.data.secret);
      setTotpRecoveryCodes([]);
      setTotpError("");
      setView("totp-setup");
    } catch {
      setError("Greška pri pokretanju podešavanja autentifikatora");
    } finally { setLoading(false); }
  };

  // Confirm TOTP with first code
  const handleTotpConfirm = async (totpCode: string) => {
    setTotpLoading(true);
    setTotpError("");
    try {
      const res = await authService.confirmTotpSetup(totpCode);
      setTotpRecoveryCodes(res.data.recoveryCodes);
      setEnabled(true);
      setMethod("totp");
    } catch {
      setTotpError("Pogrešan kod! Proverite da li je vreme na uređaju ispravno");
    } finally { setTotpLoading(false); }
  };

  const handleTotpDone = () => { setView("row"); };
  const handleTotpCancel = () => { setView("row"); setTotpError(""); };

  // Disable 2FA (any method)
  const disable2FA = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      await authService.toggle2FA(false);
      setEnabled(false);
      setMethod("email");
    } catch {
      setError("Greška pri isključivanju 2FA");
    } finally { setLoading(false); }
  };

  if (view === "totp-setup") {
    return (
      <div className="py-2">
        <TotpSetupWizard
          otpauthUrl={otpauthUrl}
          secret={totpSecret}
          recoveryCodes={totpRecoveryCodes.length > 0 ? totpRecoveryCodes : undefined}
          loading={totpLoading}
          error={totpError}
          onConfirm={handleTotpConfirm}
          onErrorClear={() => setTotpError("")}
          onDone={handleTotpDone}
          onCancel={handleTotpCancel}
        />
      </div>
    );
  }

  const toggleEl = (
    <div className={`relative inline-flex items-center h-5 w-9 rounded-full transition-colors duration-200 pointer-events-none ${enabled ? "bg-primary-500" : "bg-gray-200"}`}>
      <span className={`inline-block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${enabled ? "translate-x-4.5" : "translate-x-0.5"}`} />
    </div>
  );

  const desc = (
    <>
      {enabled
        ? method === "totp"
          ? "Autentifikator aplikacija je aktivna. Kliknite za isključivanje."
          : "Email OTP je aktivan. Kliknite za isključivanje ili podesite autentifikator aplikaciju."
        : "Uključite 2FA za dodatnu zaštitu naloga. Dostupne opcije su email ili autentifikator aplikacija."}
      {enabled && method === "email" && (
        <>
          {" "}
          <Button
          variant="secondary"
            onClick={() => { startTotpSetup(); }}
            disabled={loading}
            className="inline-flex items-center text-nowrap gap-1 mt-2 text-xs hover:cursor-pointer transition-colors"
          >
            <TwoFAIcon size={16} /> Podesite autentifikator
          </Button>
        </>
      )}
      {enabled && method === "totp" && (
        <span className="inline-flex items-center gap-2 mt-1">
          <span className="text-green-600 font-medium text-xs flex">Autentifikator aktivan <CheckCircle className="mt-0.5 ml-1" size={14} /></span>
          <span className="text-gray-300">·</span>
          <button
            onClick={(e) => { e.stopPropagation(); startTotpSetup(); }}
            disabled={loading}
            className="text-gray-500 hover:text-gray-700 text-xs flex gap-x-2 hover:cursor-pointer"
          >
            Promena aplikacije <Shield className="mt-0.5" size={14} />
          </button>
        </span>
      )}
    </>
  );

  return (
    <>
      <SRow
        icon={<FingerprintIcon size={18} />}
        label="Dvofaktorska autentifikacija"
        desc={desc}
        right={toggleEl}
        onClick={enabled ? disable2FA : toggleEmailOTP}
        disabled={enabled === null || loading}
      />

      {error && <ErrBanner msg={error} />}
    </>
  );
}
