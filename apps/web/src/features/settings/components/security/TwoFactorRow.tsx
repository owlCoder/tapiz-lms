// Row for 2FA settings: toggle email OTP or set up TOTP authenticator app.
import { useState, useEffect } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "../../../auth/hooks/useAuth";
import { FormError, Switch } from "@tapizlabs/ui";
import { Fingerprint, TwoFAIcon, Gear, RefreshCw, WarningTriangle } from "@tapizlabs/ui";
import TotpSetupWizard from "../../../auth/components/TotpSetupWizard";
import { Button } from "@tapizlabs/ui";

type View = "row" | "totp-setup";

export function TwoFactorRow({
  twoFactorEnabled,
  twoFactorMethod,
  compact = false,
  statusError = false,
  onRetryStatus,
}: {
  twoFactorEnabled?: boolean;
  twoFactorMethod?: string | null;
  compact?: boolean;
  statusError?: boolean;
  onRetryStatus?: () => void;
}) {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";
  const isAdminRole = isSuperAdmin || isFacultyManager;

  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [method, setMethod] = useState<"email" | "totp">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>("row");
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
      setView("totp-setup");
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
      setError(t("twoFactor.errDisable"));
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

  const desc = effectiveEnabled
    ? effectiveMethod === "totp"
      ? t("twoFactor.totpActive")
      : t("twoFactor.emailActive")
    : t("twoFactor.disabled");

  if (compact) {
    return (
      <div>
        <div className="flex min-h-[5.25rem] items-center gap-3.5 px-4 py-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-300/9 text-primary-300 transition-colors duration-200 group-hover:bg-primary-300/13 motion-reduce:transition-none">
            <Fingerprint size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-txt-1">{t("twoFactor.label")}</span>
            <span className="mt-1 block text-xs-plus leading-relaxed text-txt-2">{desc}</span>
          </span>
          <Switch
            checked={!!effectiveEnabled}
            disabled={effectiveEnabled === null || loading}
            onChange={() => void (effectiveEnabled ? disable2FA() : toggleEmailOTP())}
          />
        </div>
        {effectiveEnabled ? (
          <div className="mx-4 mb-4 ml-[4.375rem] flex flex-col gap-3 rounded-xl border border-border/70 bg-ink-100/45 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-txt-1">
                {effectiveMethod === "totp" ? t("twoFactor.authenticatorActive") : t("twoFactor.emailMethod")}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-txt-2">
                {effectiveMethod === "totp" ? t("twoFactor.authenticatorActiveDesc") : t("twoFactor.authenticatorOptionDesc")}
              </p>
            </div>
            <Button
              className="w-full shrink-0 sm:w-auto"
              variant="primary"
              onClick={startTotpSetup}
              disabled={loading}
              icon={effectiveMethod === "totp" ? <Gear size={14} /> : <TwoFAIcon size={16} />}
              size="sm"
            >
              {effectiveMethod === "totp" ? t("twoFactor.settings") : t("twoFactor.setupAuthenticator")}
            </Button>
          </div>
        ) : null}
        <div
          aria-live="polite"
          className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            displayError ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="mx-4 mb-4 ml-[4.375rem] flex items-center gap-2.5 rounded-xl border border-warn/30 bg-warn/6 px-3 py-2.5 text-xs-plus font-medium text-warn">
              <WarningTriangle size={15} className="shrink-0" />
              <span className="min-w-0 flex-1">{displayError}</span>
              {effectiveEnabled === null ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  icon={<RefreshCw size={13} />}
                  aria-label={t("twoFactor.retry")}
                  onClick={onRetryStatus ?? (() => {
                    setError(null);
                    setStatusRetryKey((current) => current + 1);
                  })}
                >
                  {t("twoFactor.retry")}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex min-h-20 items-center gap-3.5 px-4 py-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-300/9 text-primary-300">
          <Fingerprint size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-txt-1">{t("twoFactor.label")}</span>
          <span className="mt-1 block text-xs-plus leading-relaxed text-txt-2">{desc}</span>
        </span>
        <Switch
          checked={!!effectiveEnabled}
          disabled={effectiveEnabled === null || loading}
          onChange={() => void (effectiveEnabled ? disable2FA() : toggleEmailOTP())}
        />
      </div>
      {effectiveEnabled ? (
        <div className="mx-4 mb-4 ml-[4.375rem]">
          <Button
            variant="primary"
            onClick={startTotpSetup}
            disabled={loading}
            icon={effectiveMethod === "totp" ? <Gear size={14} /> : <TwoFAIcon size={16} />}
            size="sm"
          >
            {effectiveMethod === "totp" ? t("twoFactor.settings") : t("twoFactor.setupAuthenticator")}
          </Button>
        </div>
      ) : null}
      <FormError message={displayError ?? ""} />
    </div>
  );
}
