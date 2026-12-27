import { useEffect, useState } from "react";
import { authService } from "@tapizlabs/sdk/auth";
import { BaseModal, Button, Gear, Switch, TwoFAIcon } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import TotpSetupWizard from "../../../auth/components/TotpSetupWizard";
import { useAuth } from "../../../auth/hooks/useAuth";
import { SettingLine } from "../shared/SettingLine";
import { SettingsError } from "../shared/SettingsError";

interface TwoFactorLineProps {
  twoFactorEnabled?: boolean;
  twoFactorMethod?: string | null;
  statusError?: boolean;
  onRetryStatus?: () => void;
}

/** Two-step sign-in: the switch here, the authenticator app set up in a dialog. */
export function TwoFactorLine({ twoFactorEnabled, twoFactorMethod, statusError = false, onRetryStatus }: TwoFactorLineProps) {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";
  const isAdminRole = isSuperAdmin || isFacultyManager;

  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [method, setMethod] = useState<"email" | "totp">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settingUp, setSettingUp] = useState(false);
  const [statusRetryKey, setStatusRetryKey] = useState(0);

  // TOTP setup state
  const [otpauthUrl, setOtpauthUrl] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [totpRecoveryCodes, setTotpRecoveryCodes] = useState<string[]>([]);
  const [totpError, setTotpError] = useState("");
  const [totpLoading, setTotpLoading] = useState(false);

  useEffect(() => {
    if (isAdminRole) return;
    authService.get2FAStatus()
      .then((r) => { setEnabled(r.data.enabled); setMethod(r.data.method ?? "email"); })
      .catch(() => {
        setEnabled(null);
        setError(t("twoFactor.errLoad"));
      });
  }, [isAdminRole, statusRetryKey, t]);
  const effectiveEnabled = isAdminRole
    ? enabled ?? (statusError ? null : twoFactorEnabled ?? null)
    : enabled;
  const effectiveMethod = isAdminRole && enabled === null
    ? ((twoFactorMethod as "email" | "totp" | null) ?? "totp")
    : method;
  const displayError = error ?? (statusError ? t("twoFactor.errLoad") : null);

  // Toggle email OTP on/off
  const toggleEmailOTP = async () => {
    if (effectiveEnabled === null || loading) return;
    setLoading(true);
    setError(null);
    try {
      await authService.toggle2FA(!effectiveEnabled, "email");
      setEnabled(!effectiveEnabled);
      setMethod("email");
    } catch {
      setError(t("twoFactor.errToggle"));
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
      setSettingUp(true);
    } catch {
      setError(t("twoFactor.errSetup"));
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
      setTotpError(t("twoFactor.errCode"));
    } finally { setTotpLoading(false); }
  };

  const closeSetup = () => { setSettingUp(false); setTotpError(""); };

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
      setError(t("twoFactor.errDisable"));
    } finally { setLoading(false); }
  };

  const description = effectiveEnabled
    ? effectiveMethod === "totp"
      ? t("twoFactor.totpActive")
      : t("twoFactor.emailActive")
    : t("twoFactor.disabled");

  return (
    <div className="border-t border-(--tapiz-card-border) first:border-t-0">
      <SettingLine label={t("twoFactor.label")} hint={description}>
        <Switch
          label={<span className="sr-only">{t("twoFactor.label")}</span>}
          checked={!!effectiveEnabled}
          disabled={effectiveEnabled === null || loading}
          onChange={() => void (effectiveEnabled ? disable2FA() : toggleEmailOTP())}
        />
      </SettingLine>
      {effectiveEnabled ? (
        <div className="pb-2.5">
          <Button
            variant="secondary"
            size="sm"
            icon={effectiveMethod === "totp" ? <Gear size={14} /> : <TwoFAIcon size={16} />}
            disabled={loading}
            onClick={startTotpSetup}
          >
            {effectiveMethod === "totp" ? t("twoFactor.settings") : t("twoFactor.setupAuthenticator")}
          </Button>
        </div>
      ) : null}
      {displayError ? (
        <SettingsError
          message={displayError}
          retryLabel={t("twoFactor.retry")}
          onRetry={onRetryStatus ?? (() => {
            setError(null);
            setStatusRetryKey((current) => current + 1);
          })}
        />
      ) : null}
      {settingUp ? (
        <BaseModal isOpen size="xl" icon={<TwoFAIcon size={18} />} title={t("twoFactor.setupAuthenticator")} onClose={closeSetup}>
          <TotpSetupWizard
            otpauthUrl={otpauthUrl}
            secret={totpSecret}
            recoveryCodes={totpRecoveryCodes.length > 0 ? totpRecoveryCodes : undefined}
            loading={totpLoading}
            error={totpError}
            onConfirm={handleTotpConfirm}
            onErrorClear={() => setTotpError("")}
            onDone={closeSetup}
            onCancel={closeSetup}
          />
        </BaseModal>
      ) : null}
    </div>
  );
}
