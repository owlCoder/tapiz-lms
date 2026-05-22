import { useNamespace } from '../../../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { env } from "../../../../lib/env";
import { Link } from "react-router-dom";
import { Alert, Mail, Eye, EyeOff, ArrowRight, LockIcon, QrCode } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { loginSchema, type LoginFields } from "../../schemas/authSchemas";
import { useState, lazy, Suspense } from "react";

const QrLoginPanel = lazy(() => import("./QrLoginPanel"));

type LoginTab = "password" | "qr";

interface LoginFormProps {
  loading: boolean;
  error: string;
  shake: boolean;
  onSubmit: (email: string, password: string) => void;
  onErrorClear: () => void;
}

export default function LoginForm({ loading, error, shake, onSubmit, onErrorClear }: LoginFormProps) {
  const { t } = useNamespace('auth');
  const [showPw, setShowPw] = useState(false);
  const [tab, setTab] = useState<LoginTab>("password");
  const { register, handleSubmit } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
  });

  const onValid = (data: LoginFields) => onSubmit(data.email, data.password);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("login.welcomeBack", "Welcome back")}</h1>
        <p className="text-gray-400 mt-1 text-sm">{t("login.enterCredentials", "Enter your login details")}</p>
      </div>

      <div className="flex border border-border overflow-hidden mb-6 text-sm font-medium" style={{ background: "var(--color-ink-300)" }}>
        <button
          type="button"
          onClick={() => setTab("password")}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors"
          style={tab === "password" ? { background: "var(--color-primary-700)", color: "#fff" } : { background: "transparent", color: "var(--color-txt-3)" }}
        >
          <LockIcon size={14} />
          {t("login.tabPassword", "Lozinka")}
        </button>
        <button
          type="button"
          onClick={() => setTab("qr")}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors"
          style={tab === "qr" ? { background: "var(--color-primary-700)", color: "#fff" } : { background: "transparent", color: "var(--color-txt-3)" }}
        >
          <QrCode size={14} />
          {t("login.tabQr", "QR kod")}
        </button>
      </div>

      {tab === "qr" && (
        <Suspense fallback={<div className="w-full h-64 bg-gray-100 rounded-2xl animate-pulse" />}>
          <QrLoginPanel />
        </Suspense>
      )}

      {tab === "password" && (
        <>
          {env.VITE_DEV_ENV === "true" && (
            <div
              className="mb-4 flex items-start gap-2.5 px-4 py-3 bg-primary-50 border border-primary-200 rounded-xl text-sm text-primary-800"
              style={{ animation: "var(--animate-scale-in)" }}
            >
              <div className="pt-0.5 shrink-0"><Alert size={15} className="text-primary-500" /></div>
              <div>
                <p className="font-semibold">{t("login.devEnv", "Test environment")}</p>
                <p className="text-primary-700 text-xs mt-0.5">
                  {t("login.devEnvDesc", "This is a development version. Data is not real.")}
                </p>
                <p className="text-primary-700 text-xs mt-2">
                  {t("login.devEnvLink", "If you are here by mistake, go to the production version")} <a className="underline" href="https://tapiz-prod.vercel.app">Tapiz LMS</a>.
                </p>
                <br />
                <h3 className="font-medium">{t("login.testAccounts", "Test accounts")}</h3>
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
              <p className="pb-1">{t("forgotPassword.emailLabel")}</p>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                  <Mail />
                </span>
                <input
                  type="email"
                  className="input-field pl-10"
                  placeholder="prezime.pr1.2026@uns.ac.rs"
                  autoComplete="email"
                  {...register("email", { onChange: () => onErrorClear() })}
                />
              </div>
            </div>

            <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}>
              <p className="pb-1">{t("resetPassword.newPassword", "Password")}</p>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600 pointer-events-none">
                  <LockIcon />
                </span>
                <input
                  type={showPw ? "text" : "password"}
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...register("password", { onChange: () => onErrorClear() })}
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
                onClick={handleSubmit(onValid)}
                loading={loading}
                icon={<LockIcon size={15} />}
                iconRight={!loading ? <ArrowRight size={15} /> : undefined}
              >
                {loading ? t("login.loggingIn", "Signing in...") : t("login.submit", "Sign in")}
              </Button>
            </div>
          </div>
        </>
      )}

      <p
        className="mt-6 text-center text-sm text-gray-400"
        style={{ animation: "var(--animate-fade-in)", animationDelay: "400ms" }}
      >
        {t("register.alreadyHaveAccount", "Don't have an account?")}{" "}
        <Link to="/register" className="font-semibold text-primary-700 hover:text-primary-800 transition-colors">
          {t("register.signInLink", "Sign up")}
        </Link>
      </p>

      <p
        className="mt-3 text-center text-sm text-gray-400"
        style={{ animation: "var(--animate-fade-in)", animationDelay: "460ms" }}
      >
        <Link to="/forgot-password" className="font-medium text-gray-500 hover:text-primary-700 transition-colors">
          {t("forgotPassword.headline")}
        </Link>
      </p>
    </>
  );
}
