import { useNamespace } from '../../../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { env } from "../../../../lib/env";
import { Link } from "react-router-dom";
import { Info, Mail, Eye, EyeOff, ArrowRight, Lock, QrCode, Key } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { loginSchema, type LoginFields } from "../../schemas/authSchemas";
import { useState, lazy, Suspense } from "react";

const QrLoginPanel = lazy(() => import("./QrLoginPanel"));

// Mirrors QrLoginPanel's layout (instruction line + white card with a 48x48
// slot) so the lazy-load fallback and the panel's own "loading" state look
// identical - the chunk load and QR generation cause no layout shift.
function QrPanelPlaceholder() {
  return (
    <div className="login-tabpanel flex flex-col items-center gap-4 py-2" aria-hidden>
      <div className="h-5 w-56 max-w-full rounded bg-ink-100 animate-pulse" />
      <div className="p-3 bg-white rounded-2xl shadow border border-gray-100">
        <div className="w-48 h-48 bg-ink-100 rounded-xl animate-pulse" />
      </div>
    </div>
  );
}

type LoginTab = "password" | "qr";

interface LoginFormProps {
  loading: boolean;
  error: string;
  shake: boolean;
  onSubmit: (email: string, password: string) => void;
  onErrorClear: () => void;
  /** Omitted when the browser has no WebAuthn support, which hides the passkey option entirely. */
  onPasskeyLogin?: () => void;
}

export default function LoginForm({ loading, error, shake, onSubmit, onErrorClear, onPasskeyLogin }: LoginFormProps) {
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
        <h1 className="font-display text-3xl font-bold text-txt-1 tracking-tight">{t("login.welcomeBack", "Welcome back")}</h1>
        <p className="text-txt-3 mt-1.5 text-sm">{t("login.enterCredentials", "Enter your login details")}</p>
      </div>

      <div className="login-tablist flex mb-6 text-sm font-medium" role="tablist" aria-label={t("login.tabAria", "Login method") }>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "password"}
          aria-controls="login-password-panel"
          id="login-password-tab"
          onClick={() => setTab("password")}
          className={`login-tab-btn flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors ${tab === "password" ? "is-active" : ""}`}
        >
          <Lock size={14} />
          {t("login.tabPassword", "Lozinka")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "qr"}
          aria-controls="login-qr-panel"
          id="login-qr-tab"
          onClick={() => setTab("qr")}
          className={`login-tab-btn flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors ${tab === "qr" ? "is-active" : ""}`}
        >
          <QrCode size={14} />
          {t("login.tabQr", "QR kod")}
        </button>
      </div>

      {tab === "qr" && (
        <Suspense fallback={<QrPanelPlaceholder />}>
          <div key="qr" className="login-tabpanel" role="tabpanel" id="login-qr-panel" aria-labelledby="login-qr-tab">
            <QrLoginPanel />
          </div>
        </Suspense>
      )}

      {tab === "password" && (
        <div key="password" className="login-tabpanel" role="tabpanel" id="login-password-panel" aria-labelledby="login-password-tab">
          {env.devEnv === "true" && (
            <div className="login-dev-banner mb-4 flex items-start gap-2.5 rounded-md border border-primary-300/20 bg-tint-lavender px-4 py-3 text-sm text-primary-300">
              <div className="pt-0.5 shrink-0"><Info size={15} /></div>
              <div>
                <p className="font-semibold">{t("login.devEnv", "Test environment")}</p>
                <p className="text-xs mt-0.5 opacity-80">
                  {t("login.devEnvDesc", "This is a development version. Data is not real.")}
                </p>
                <p className="text-xs mt-2 opacity-80">
                  {t("login.devEnvLink", "If you are here by mistake, go to the production version")} <a className="underline" href={env.prodUrl ?? "https://tapiz.site"}>Tapiz LMS</a>.
                </p>
                <br />
                <h3 className="font-medium">{t("login.testAccounts", "Test accounts")}</h3>
                <p className="text-xs mt-1"><span className="font-semibold">{t("roles.assistant")}:</span><br /><span className="font-mono">assistant@example.com</span> · <span className="font-mono">123456</span></p>
                <p className="text-xs mt-1"><span className="font-semibold">{t("roles.faculty_manager")}:</span><br /><span className="font-mono">manager@example.com</span> · <span className="font-mono">123456</span> · {t("login.devEnv2faContact", "za 2FA kod obratite se administratoru")}</p>
                <p className="text-xs mt-1"><span className="font-semibold">{t("roles.super_admin")}:</span><br /><span className="font-mono">admin@example.com</span> · <span className="font-mono">123456</span> · {t("login.devEnv2faContact", "za 2FA kod obratite se administratoru")}</p>
              </div>
            </div>
          )}

          <form className={`space-y-4 ${shake ? "login-shake" : ""}`} onSubmit={handleSubmit(onValid)}>
            <FormError message={error} className="mb-5" />

            <div className="login-fade-step step-1">
              <p className="pb-1">{t("forgotPassword.emailLabel")}</p>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-txt-4 pointer-events-none [&>svg]:size-4">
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

            <div className="login-fade-step step-2">
              <p className="pb-1">{t("login.passwordLabel", "Lozinka")}</p>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-txt-4 pointer-events-none [&>svg]:size-4">
                  <Lock />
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2 transition-colors [&>svg]:size-4"
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            <div className="login-fade-step step-3">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                size="lg"
                loading={loading}
                icon={<Lock size={15} />}
                iconRight={!loading ? <ArrowRight size={15} /> : undefined}
              >
                {loading ? t("login.loggingIn", "Signing in...") : t("login.submit", "Sign in")}
              </Button>
            </div>
          </form>

          {onPasskeyLogin ? (
            <div className="login-fade-step step-3 mt-4">
              <div className="mb-4 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-border/60" />
                <span className="text-xs text-txt-4">{t("login.or", "or")}</span>
                <span className="h-px flex-1 bg-border/60" />
              </div>
              <Button
                type="button"
                variant="secondary"
                fullWidth
                size="lg"
                disabled={loading}
                onClick={onPasskeyLogin}
                icon={<Key size={15} />}
              >
                {t("passkeys.signIn")}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <p className="login-fade-link login-fade-link-1 mt-6 text-center text-sm text-txt-3">
        {t("login.noAccount", "Don't have an account?")}{" "}
        <Link to="/register" className="auth-link font-semibold transition-colors">
          {t("login.registerLink", "Sign up")}
        </Link>
      </p>

      <p className="login-fade-link login-fade-link-2 mt-3 text-center text-sm text-txt-3">
        <Link to="/forgot-password" className="font-medium text-txt-3 hover:text-txt-1 transition-colors">
          {t("forgotPassword.headline")}
        </Link>
      </p>
    </>
  );
}

