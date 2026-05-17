// Row for 2FA settings: toggle email OTP or set up TOTP authenticator app.
import { useState, useEffect } from "react";
import { authService } from "../../../services/authService";
import { useAuth } from "../../auth/hooks/useAuth";
import { SRow, ErrBanner } from "./SettingsSection";
import { FingerprintIcon, TwoFAIcon, Gear } from "../../../shared/components/icons";
import TotpSetupWizard from "../../auth/components/TotpSetupWizard";
import { Button } from "../../../shared/components/ui/forms/Button";

type View = "row" | "totp-setup";

export function TwoFactorRow({ twoFactorEnabled, twoFactorMethod }: { twoFactorEnabled?: boolean; twoFactorMethod?: string | null }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";
  const isAdminRole = isSuperAdmin || isFacultyManager;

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
    if (isAdminRole) {
      setEnabled(twoFactorEnabled ?? false);
      setMethod((twoFactorMethod as "email" | "totp") ?? "totp");
      return;
    }
    authService.get2FAStatus()
      .then((r) => { setEnabled(r.data.enabled); setMethod(r.data.method ?? "email"); })
      .catch(() => setEnabled(false));
  }, [isAdminRole, twoFactorEnabled, twoFactorMethod]);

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
      setTotpError("Pogrešan kod! Proverite da li je vreme na uredaju ispravno");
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
      setError("Greška pri iskljucivanju 2FA");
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
          ? "Autentifikator aplikacija je aktivna. Kliknite za iskljucivanje."
          : "Kodovi se šalju na registrovani email. Kliknite za iskljucivanje ili podesite autentifikator aplikaciju."
        : "Ukljucite 2FA za dodatnu zaštitu naloga. Dostupne opcije su email ili autentifikator aplikacija."}
      {enabled && method === "email" && (
        <>
          {" "}
          <Button
            variant="secondary"
            onClick={() => { startTotpSetup(); }}
            disabled={loading}
            className="inline-flex items-center text-nowrap gap-1 mt-2 text-xs hover:cursor-pointer transition-colors py-2 px-3"
            size="xs"
          >
            <TwoFAIcon size={16} /> Podesite autentifikator
          </Button>
        </>
      )}
      {enabled && method === "totp" && (
        <div className="mt-2">
          <span onClick={(e) => e.stopPropagation()}>
            <Button
              variant="secondary"
              onClick={startTotpSetup}
              disabled={loading}
              className="text-xs py-2 px-3"
              size="xs"
            >
              <Gear size={14} className="shrink-0" />
              Podešavanje
            </Button>
          </span>
        </div>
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
