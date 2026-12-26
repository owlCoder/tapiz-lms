import { useNamespace } from '../../../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { env } from "../../../../lib/env";
import { Link } from "react-router-dom";
import { Info, Mail, Eye, EyeOff, Lock, QrCode, Key, User } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { loginSchema, type LoginFields } from "../../schemas/authSchemas";
import { useState, lazy, Suspense } from "react";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { BotCheck, type BotCheckStatus } from "../../bot-check";

const QrLoginPanel = lazy(() => import("./QrLoginPanel"));

// Mirrors QrLoginPanel's layout (instruction line + white card with a 48x48
// slot) so the lazy-load fallback and the panel's own "loading" state look
// identical - the chunk load and QR generation cause no layout shift.
function QrPanelPlaceholder() {
  return <PageLoadingState size="compact" />;
}

type LoginTab = "password" | "qr";

interface LoginFormProps {
  loading: boolean;
  error: string;
  shake: boolean;
  onSubmit: (email: string, password: string) => void;
  onErrorClear: () => void;
  botStatus: BotCheckStatus;
  onBotRetry: () => void;
}

export default function LoginForm({ loading, error, shake, onSubmit, onErrorClear, botStatus, onBotRetry }: LoginFormProps) {
  const { t } = useNamespace('auth');
  const [showPw, setShowPw] = useState(false);
  const [tab, setTab] = useState<LoginTab>("password");
  const { register, handleSubmit } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
  });

  const onValid = (data: LoginFields) => onSubmit(data.email, data.password);
  const tabClass = (active: boolean) =>
    `flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold ${active ? "bg-ink-200 text-txt-1 shadow-(--tapiz-card-shadow)" : "text-txt-3 hover:text-txt-1"}`;

  return (
    <>
      <h1 className="auth-title">{t("login.title")}</h1>
      <p className="auth-subtitle">{t("login.subtitle")}</p>

      <div className="mt-5 flex gap-1 rounded-xl bg-ink-300 p-1" role="tablist" aria-label={t("login.tabAria")}>
        <button type="button" role="tab" aria-selected={tab === "password"} aria-controls="login-password-panel" id="login-password-tab" onClick={() => setTab("password")} className={tabClass(tab === "password")}>
          <Key size={15} />
          {t("login.tabPassword")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "qr"} aria-controls="login-qr-panel" id="login-qr-tab" onClick={() => setTab("qr")} className={tabClass(tab === "qr")}>
          <QrCode size={15} />
          {t("login.tabQr")}
        </button>
      </div>

      {tab === "qr" && (
        <Suspense fallback={<QrPanelPlaceholder />}>
          <div className="mt-4" role="tabpanel" id="login-qr-panel" aria-labelledby="login-qr-tab">
            <QrLoginPanel />
          </div>
        </Suspense>
      )}

      {tab === "password" && (
        <div className="mt-4" role="tabpanel" id="login-password-panel" aria-labelledby="login-password-tab">
          {/* Read at build time, not from the parsed `env`: the test accounts below must not
              be present at all in a production bundle. */}
          {import.meta.env.VITE_TAPIZ_DEV_ENV === "true" && (
            <div className="login-dev-banner mb-4 flex items-start gap-2.5 rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-4 py-3 text-sm text-txt-1">
              <div className="pt-0.5 shrink-0"><Info size={15} /></div>
              <div>
                <p className="font-semibold">{t("login.devEnv", "Test environment")}</p>
                <p className="text-xs mt-0.5 text-txt-2">
                  {t("login.devEnvDesc", "This is a development version. Data is not real.")}
                </p>
                <p className="text-xs mt-2 text-txt-2">
                  {t("login.devEnvLink", "If you are here by mistake, go to the production version")} <a className="text-primary-700 underline" href={env.prodUrl ?? "https://tapizlms.vercel.app"}>Tapiz LMS</a>.
                </p>
                <br />
                <h2 className="font-medium">{t("login.testAccounts", "Test accounts")}</h2>
                <p className="text-xs mt-1"><span className="font-semibold">{t("roles.assistant")}:</span><br /><span className="font-mono">assistant@example.com</span> · <span className="font-mono">123456</span></p>
                <p className="text-xs mt-1"><span className="font-semibold">{t("roles.faculty_manager")}:</span><br /><span className="font-mono">manager@example.com</span> · <span className="font-mono">123456</span> · {t("login.devEnv2faContact", "za 2FA kod obratite se administratoru")}</p>
                <p className="text-xs mt-1"><span className="font-semibold">{t("roles.super_admin")}:</span><br /><span className="font-mono">admin@example.com</span> · <span className="font-mono">123456</span> · {t("login.devEnv2faContact", "za 2FA kod obratite se administratoru")}</p>
              </div>
            </div>
          )}

          <form className={`space-y-4 ${shake ? "login-shake" : ""}`} onSubmit={handleSubmit(onValid)}>
            <FormError message={error} />

            <div>
              <label htmlFor="login-email" className="auth-label">{t("forgotPassword.emailLabel")}</label>
              <div className="auth-field">
                <Mail size={17} />
                <input id="login-email" type="email" className="input-field" autoComplete="username" {...register("email", { onChange: () => onErrorClear() })} />
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="login-password" className="auth-label">{t("login.passwordLabel")}</label>
                <Link to="/forgot-password" className="auth-textlink mb-1.5">{t("forgotPassword.headline")}</Link>
              </div>
              <div className="auth-field has-action">
                <Lock size={17} />
                <input id="login-password" type={showPw ? "text" : "password"} className="input-field" autoComplete="current-password" {...register("password", { onChange: () => onErrorClear() })} />
                <button type="button" className="auth-field-action" onClick={() => setShowPw((v) => !v)} aria-pressed={showPw} aria-label={showPw ? t("login.hidePassword") : t("login.showPassword")}>
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <BotCheck status={botStatus} onRetry={onBotRetry} />

            <Button type="submit" variant="primary" fullWidth size="lg" loading={loading} icon={<Lock size={16} />}>
              {loading ? t("login.loggingIn") : t("login.submit")}
            </Button>
          </form>
        </div>
      )}

      <p className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm text-txt-3">
        {t("login.noAccount")}
        <Link to="/register" className="auth-textlink"><User size={15} />{t("login.registerLink")}</Link>
      </p>
    </>
  );
}
