import { useNamespace } from '../../i18n/useNamespace';
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { authService, storeRefreshToken } from "@tapizlabs/sdk/auth";
import { InfoBanner } from "@tapizlabs/ui";
import { useAuth } from "../../features/auth";
import { AuthLayout } from "../../features/auth/components/layout/AuthLayout";
import { useBotCheck } from "../../features/auth/bot-check";
import { getApiErrorCode, useApiError } from "../../shared/hooks/useApiError";
import { LoginForm, TwoFactorForm, TotpSetupWizard, useSessionEndedNotice } from "../../features/auth";
import { roleHome } from "../../utils/roleHome";
import { consumePostLoginRedirect } from "../../features/auth/postLoginRedirect";
import type { UserRole } from "../../types/UserRole";

type View = "login" | "2fa" | "totp-setup";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [shake, setShake]     = useState(false);
  const [error, setError]     = useState("");
  const [view, setView]       = useState<View>("login");

  const [challengeToken, setChallengeToken] = useState("");
  const [twoFactorEmail, setTwoFactorEmail]   = useState("");
  const [twoFactorMethod, setTwoFactorMethod] = useState<"email" | "totp">("email");

  const [adminTempToken, setAdminTempToken]         = useState("");
  const [totpSetupData, setTotpSetupData]           = useState<{ otpauthUrl: string; secret: string; recoveryCodes: string[] } | null>(null);
  const [totpConfirmedCodes, setTotpConfirmedCodes] = useState<string[] | undefined>(undefined);
  const [totpFinalAuth, setTotpFinalAuth]           = useState<{ token: string; role: string; firstName: string; lastName: string } | null>(null);

  const { t } = useNamespace('auth');
  const { login } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const botCheck = useBotCheck();
  const { resolveApiError } = useApiError();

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
      const res = await authService.login(email, password, await botCheck.solution());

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
        setChallengeToken(res.data.challengeToken ?? "");
        setTwoFactorEmail(res.data.email!);
        setTwoFactorMethod(res.data.twoFactorMethod ?? "email");
        setView("2fa");
        setLoading(false);
        return;
      }

      if (!applyLogin(res.data)) setLoading(false);
    } catch (err) {
      // A solution works once, so the next attempt needs a new one.
      botCheck.renew();
      const status = (err as { status?: number }).status;
      if (getApiErrorCode(err)) triggerShake(resolveApiError(err, t("login.errors.loginError")));
      else if (status === 429) triggerShake(t("login.errors.tooManyAttempts"));
      else if (status === undefined) triggerShake(t("login.errors.serverError"));
      else triggerShake(t("login.errors.loginError"));
      setLoading(false);
    }
  };

  const handle2FASubmit = async (code: string) => {
    if (code.length < 6) { triggerShake(t("login.errors.enterCode")); return; }
    setLoading(true);
    setError("");
    try {
      const res = await authService.verify2FA(twoFactorEmail, code, challengeToken);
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
    <AuthLayout>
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
              botStatus={botCheck.status}
              onBotRetry={botCheck.renew}
            />
          )}
    </AuthLayout>
    </>
  );
}
