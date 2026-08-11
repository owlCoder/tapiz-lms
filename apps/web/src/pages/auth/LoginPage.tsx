import { useNamespace } from '../../i18n/useNamespace';
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { authService, storeRefreshToken } from "@tapizlabs/sdk/auth";
import { InfoBanner } from "@tapizlabs/ui";
import { useAuth } from "../../features/auth";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { LoginForm, LoginLeftPanel, TwoFactorForm, TotpSetupWizard, useSessionEndedNotice } from "../../features/auth";
import { roleHome } from "../../utils/roleHome";
import { consumePostLoginRedirect } from "../../features/auth/postLoginRedirect";
import { useApplySkin } from "../../shared/hooks/useApplySkin";
import { signInWithPasskey, passkeySupported } from "../../features/settings";
import type { UserRole } from "../../types/UserRole";
import "../../css/auth-page.css";

type View = "login" | "2fa" | "totp-setup";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [shake, setShake]     = useState(false);
  const [error, setError]     = useState("");
  const [view, setView]       = useState<View>("login");

  const [twoFactorEmail, setTwoFactorEmail]   = useState("");
  const [twoFactorMethod, setTwoFactorMethod] = useState<"email" | "totp">("email");

  const [adminTempToken, setAdminTempToken]         = useState("");
  const [totpSetupData, setTotpSetupData]           = useState<{ otpauthUrl: string; secret: string; recoveryCodes: string[] } | null>(null);
  const [totpConfirmedCodes, setTotpConfirmedCodes] = useState<string[] | undefined>(undefined);
  const [totpFinalAuth, setTotpFinalAuth]           = useState<{ token: string; role: string; firstName: string; lastName: string } | null>(null);

  const { t } = useNamespace('auth');
  const { login } = useAuth();
  useApplySkin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const sessionEndedReason = useSessionEndedNotice();

  const triggerShake = (msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const applyLogin = (payload: { token?: string; role?: string; firstName?: string; lastName?: string; facultyLogoUrl?: string | null; refreshToken?: string | null }) => {
    if (!payload.token || !payload.role || !payload.firstName || !payload.lastName) {
      triggerShake(t("login.errors.loginError"));
      return false;
    }
    if (!["student", "assistant", "faculty_manager", "super_admin"].includes(payload.role)) {
      triggerShake(t("login.errors.loginError"));
      return false;
    }
    const { token, role, firstName, lastName, facultyLogoUrl } = payload as Required<typeof payload>;
    // Persist the rotating refresh token before any navigation. Without it the SDK falls back to
    // the non-rotating bearer refresh, which renews a session but cannot detect a replayed token.
    storeRefreshToken(payload.refreshToken);
    const oauthRedirect = consumePostLoginRedirect();
    if (oauthRedirect) {
      // OAuth consent povratak: NE diramo React auth state (bez login()/setUser).
      // login() bi okinuo re-render, a PublicOnlyRoute (omotač /login) bi tada
      // uradio <Navigate to={roleHome}> i - pošto window.location.assign nije
      // sinhron - SPA navigacija na /assistant bi se izvršila pre hard-nav-a,
      // odvodeći korisnika na dashboard umesto nazad na consent → izvorni sajt.
      // Upisujemo auth direktno u localStorage; posle hard reload-a AuthProvider
      // ga pročita (initAuthState re-dekodira JWT za role/plan/itd.) i prikaže
      // consent. Minimalni stored user - schema traži samo token+role.
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify({ token, role, firstName, lastName }));
      if (facultyLogoUrl) localStorage.setItem("facultyLogoUrl", facultyLogoUrl);
      window.location.assign(oauthRedirect);
      return true;
    }
    // Write token to localStorage before navigate so apiClient interceptor
    // can read it synchronously when dashboard queries fire on mount.
    localStorage.setItem("token", token);
    login(token, role as UserRole, firstName, lastName, facultyLogoUrl);
    queryClient.clear();
    navigate(roleHome(role), { replace: true });
    return true;
  };

  /**
   * Passkey sign-in (#155). Deliberately does not route through 2FA: a passkey is already two
   * factors by construction (possession of the authenticator plus the user verification it
   * performs), so the server returns a full session and there is no second step to run here.
   */
  const handlePasskeyLogin = async () => {
    setLoading(true);
    setError("");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("facultyLogoUrl");
    storeRefreshToken(null);
    const result = await signInWithPasskey();
    if (!result.ok) {
      // A dismissed system prompt is a normal choice, not a failure worth shouting about.
      if (!result.cancelled) triggerShake(t("passkeys.signInFailed"));
      setLoading(false);
      return;
    }
    if (!applyLogin(result.data)) setLoading(false);
  };

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setError("");
    // Drop any stale auth from a previous session before issuing a new token,
    // so an in-flight refresh/401 from the old token can't clobber this login.
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("facultyLogoUrl");
    storeRefreshToken(null);
    try {
      const res = await authService.login(email, password);

      if (res.data.requiresTotpSetup && res.data.tempToken) {
        const initRes = await authService.adminInitTotpSetup(res.data.tempToken);
        setAdminTempToken(res.data.tempToken);
        setTotpSetupData(initRes.data);
        setTotpConfirmedCodes(undefined);
        setView("totp-setup");
        setLoading(false);
        return;
      }

      if (res.data.twoFactorRequired) {
        setTwoFactorEmail(res.data.email!);
        setTwoFactorMethod(res.data.twoFactorMethod ?? "email");
        setView("2fa");
        setLoading(false);
        return;
      }

      if (!applyLogin(res.data)) setLoading(false);
    } catch (err) {
      if (err instanceof AxiosError && err.response) {
        const status = err.response.status;
        if (status === 401) {
          const msg: string = err.response.data?.message ?? "";
          if (msg.includes("odobrenje")) triggerShake(t("login.errors.accountPending"));
          else triggerShake(t("login.errors.wrongCredentials"));
        }
        else if (status === 403) triggerShake(t("login.errors.accountDeactivated"));
        else if (status === 429) triggerShake(t("login.errors.tooManyAttempts"));
        else triggerShake(t("login.errors.loginError"));
      } else if (err instanceof AxiosError && err.request) {
        triggerShake(t("login.errors.serverError"));
      } else {
        triggerShake(t("login.errors.genericError"));
      }
      setLoading(false);
    }
  };

  const handle2FASubmit = async (code: string) => {
    if (code.length < 6) { triggerShake(t("login.errors.enterCode")); return; }
    setLoading(true);
    setError("");
    try {
      const res = await authService.verify2FA(twoFactorEmail, code);
      if (!applyLogin(res.data)) setLoading(false);
    } catch {
      triggerShake(t("login.errors.wrongCode"));
      setLoading(false);
    }
  };

  const handleAdminTotpConfirm = async (code: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await authService.adminConfirmTotpSetup(adminTempToken, code);
      setTotpConfirmedCodes(res.data.recoveryCodes);
      setTotpFinalAuth({ token: res.data.token, role: res.data.role, firstName: res.data.firstName, lastName: res.data.lastName });
    } catch {
      triggerShake(t("login.errors.wrongCodeRetry"));
    } finally {
      setLoading(false);
    }
  };

  const handleAdminTotpDone = () => {
    if (totpFinalAuth) {
      applyLogin(totpFinalAuth);
    } else {
      setView("login");
      setError(t("login.errors.totpSetupSuccess"));
    }
  };

  return (
    <>
    <SEOHead title="Prijava" description="Prijavite se na Tapiz LMS." canonical="/login" noIndex />
    <main className="auth-page lp-page">
      <LoginLeftPanel />
      <div className="auth-page-content flex flex-col items-center justify-center px-6 py-12 lg:border-l lg:border-border">
        {view === "login" && (
          <div className="lg:hidden mb-8 text-center animate-fade-in-down">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3 text-txt-1">
              <EcosystemLogoMark variant="lms" size={50} tone="mono" />
            </div>
            <p className="text-sm font-semibold text-txt-1">Tapiz LMS</p>
          </div>
        )}
        <div className="w-full max-w-90 animate-fade-in-up animate-delay-100">
          {view === "login" && sessionEndedReason && (
            <div className="mb-4">
              <InfoBanner
                title={t("login.sessionEnded.title")}
                description={t("login.sessionEnded.body")}
              />
            </div>
          )}
          {view === "2fa" && (
            <TwoFactorForm
              email={twoFactorEmail}
              method={twoFactorMethod}
              loading={loading}
              error={error}
              shake={shake}
              onSubmit={handle2FASubmit}
              onBack={() => { setView("login"); setError(""); }}
              onErrorClear={() => setError("")}
            />
          )}
          {view === "totp-setup" && totpSetupData && (
            <TotpSetupWizard
              otpauthUrl={totpSetupData.otpauthUrl}
              secret={totpSetupData.secret}
              recoveryCodes={totpConfirmedCodes}
              loading={loading}
              error={error}
              onConfirm={handleAdminTotpConfirm}
              onErrorClear={() => setError("")}
              onDone={handleAdminTotpDone}
              onCancel={() => { setView("login"); setError(""); }}
            />
          )}
          {view === "login" && (
            <LoginForm
              loading={loading}
              error={error}
              shake={shake}
              onSubmit={handleLogin}
              onErrorClear={() => setError("")}
              onPasskeyLogin={passkeySupported() ? handlePasskeyLogin : undefined}
            />
          )}
        </div>
      </div>
    </main>
    </>
  );
}
