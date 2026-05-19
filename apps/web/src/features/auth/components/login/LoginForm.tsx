import { useNamespace } from '../../../../i18n/useNamespace';
// components/auth/LoginForm.tsx
import { useState } from "react";
import { Link } from "react-router-dom";

import { Alert, Mail, Eye, EyeOff, ArrowRight, LockIcon } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";

interface LoginFormProps {
  loading: boolean;
  error: string;
  shake: boolean;
  onSubmit: (email: string, password: string) => void;
  onErrorClear: () => void;
}

export default function LoginForm({
  loading,
  error,
  shake,
  onSubmit,
  onErrorClear,
}: LoginFormProps) {
  const { t } = useNamespace('auth');
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = () => onSubmit(email, password);

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("auth.login.welcomeBack", "Welcome back")}</h1>
        <p className="text-gray-400 mt-1 text-sm">{t("auth.login.enterCredentials", "Enter your login details")}</p>
      </div>

      {import.meta.env.VITE_DEV_ENV === "true" && (
        <div
          className="mb-4 flex items-start gap-2.5 px-4 py-3 bg-primary-50 border border-primary-200 rounded-xl text-sm text-primary-800"
          style={{ animation: "var(--animate-scale-in)" }}
        >
          <div className="pt-0.5 shrink-0"><Alert size={15} className="text-primary-500" /></div>
          <div>
            <p className="font-semibold">{t("auth.login.devEnv", "Test environment")}</p>
            <p className="text-primary-700 text-xs mt-0.5">
              {t("auth.login.devEnvDesc", "This is a development version. Data is not real.")}
            </p>
            <p className="text-primary-700 text-xs mt-2">
              {t("auth.login.devEnvLink", "If you are here by mistake, go to the production version")} <a className="underline" href="https://tapiz-prod.vercel.app">Tapiz LMS</a>.
            </p>

            <br />
            <h3 className="font-medium">{t("auth.login.testAccounts", "Test accounts")}</h3>
            <p className="text-xs mt-1"><span className="font-semibold">{t("roles.assistant")}:</span><br /><span className="font-mono">assistant@example.com</span> · <span className="font-mono">123456</span></p>
            <p className="text-xs mt-1"><span className="font-semibold">{t("roles.faculty_manager")}:</span><br /><span className="font-mono">manager@example.com</span> · <span className="font-mono">123456</span></p>
            <p className="text-xs mt-1"><span className="font-semibold">{t("roles.super_admin")}:</span><br /><span className="font-mono">admin@example.com</span> · <span className="font-mono">123456</span></p>
          </div>
        </div>
      )}

      <div
        className="space-y-4"
        style={shake ? { animation: "var(--animate-shake)" } : undefined}
      >
        {error && (
          <div
            className="mb-5 flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"
            style={{ animation: "var(--animate-scale-in)" }}
          >
            <div className="pt-0.5 shrink-0"><Alert size={15} /></div>
            {error}
          </div>
        )}

        <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "150ms" }}>
          <p className="pb-1">{t("auth.forgotPassword.emailLabel")}</p>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
              <Mail />
            </span>
            <input
              type="email"
              className="input-field pl-10"
              placeholder="prezime.pr1.2026@uns.ac.rs"
              value={email}
              onChange={(e) => { setEmail(e.target.value); onErrorClear(); }}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              required
              autoComplete="email"
            />
          </div>
        </div>

        <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}>
          <p className="pb-1">{t("auth.resetPassword.newPassword", "Password")}</p>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
              <LockIcon />
            </span>
            <input
              type={showPw ? "text" : "password"}
              className="input-field pl-10 pr-10"
              placeholder="••••••••"
              value={password}
              onChange={(e) => { setPassword(e.target.value); onErrorClear(); }}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              tabIndex={-1}
            >
              {showPw ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </div>

        <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "290ms" }}>
          <Button
            variant="primary"
            fullWidth
            size="lg"
            onClick={handleSubmit}
            loading={loading}
            icon={<LockIcon size={15} />}
            iconRight={!loading ? <ArrowRight size={15} /> : undefined}
          >
            {loading ? t("auth.login.loggingIn", "Signing in...") : t("auth.login.submit", "Sign in")}
          </Button>
        </div>
      </div>

      <p
        className="mt-6 text-center text-sm text-gray-400"
        style={{ animation: "var(--animate-fade-in)", animationDelay: "400ms" }}
      >
        {t("auth.register.alreadyHaveAccount", "Don't have an account?")}{" "}
        <Link to="/register" className="font-semibold text-primary-700 hover:text-primary-800 transition-colors">
          {t("auth.register.signInLink", "Sign up")}
        </Link>
      </p>

      <p
        className="mt-3 text-center text-sm text-gray-400"
        style={{ animation: "var(--animate-fade-in)", animationDelay: "460ms" }}
      >
        <Link to="/forgot-password" className="font-medium text-gray-500 hover:text-primary-700 transition-colors">
          {t("auth.forgotPassword.headline")}
        </Link>
      </p>
    </>
  );
}