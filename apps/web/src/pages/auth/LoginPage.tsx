import { useNamespace } from '../../i18n/useNamespace';
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { AxiosError } from "axios";
import { authService } from "../../services/authService";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { LogoMark } from "../../shared/components/icons";
import LoginForm from "../../features/auth/components/login/LoginForm";
import LoginLeftPanel from "../../features/auth/components/login/LoginLeftPanel";
import TwoFactorForm from "../../features/auth/components/login/TwoFactorForm";
import TotpSetupWizard from "../../features/auth/components/TotpSetupWizard";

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
  const navigate = useNavigate();

  const triggerShake = (msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const roleHome = (role: string) => {
    if (role === "assistant") return "/assistant";
    if (role === "super_admin") return "/super-admin";
    if (role === "faculty_manager") return "/faculty-manager";
    return "/dashboard";
  };

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setError("");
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

      login(res.data.token!, res.data.role!, res.data.firstName!, res.data.lastName!);
      navigate(roleHome(res.data.role!), { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError;
      if (axiosErr.response) {
        const status = axiosErr.response.status;
        if (status === 401) triggerShake(t("login.errors.wrongCredentials"));
        else if (status === 403) triggerShake(t("login.errors.accountDeactivated"));
        else if (status === 429) triggerShake(t("login.errors.tooManyAttempts"));
        else triggerShake(t("login.errors.loginError"));
      } else if (axiosErr.request) {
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
      login(res.data.token!, res.data.role!, res.data.firstName!, res.data.lastName!);
      navigate(roleHome(res.data.role!), { replace: true });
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
      login(totpFinalAuth.token, totpFinalAuth.role, totpFinalAuth.firstName, totpFinalAuth.lastName);
      navigate(roleHome(totpFinalAuth.role), { replace: true });
    } else {
      setView("login");
      setError(t("login.errors.totpSetupSuccess"));
    }
  };

  return (
    <>
    <SEOHead title="Prijava" description="Prijavite se na Tapiz LMS." canonical="/login" noIndex />
    <div className="min-h-screen flex" style={{background:"var(--color-ink-100)"}}>
      <LoginLeftPanel />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 lg:border-l lg:border-border" style={{background:"var(--color-ink-100)"}}>
        {view === "login" && (
          <div className="lg:hidden mb-8 text-center" style={{ animation: "var(--animate-fade-in-down)" }}>
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3">
              <LogoMark bgClassName="fill-primary-700/80" size={50} />
            </div>
            <p className="text-sm font-semibold text-gray-900">Tapiz LMS</p>
          </div>
        )}
        <div className="w-full max-w-90" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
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
            <LoginForm loading={loading} error={error} shake={shake} onSubmit={handleLogin} onErrorClear={() => setError("")} />
          )}
        </div>
      </div>
    </div>
    </>
  );
}
