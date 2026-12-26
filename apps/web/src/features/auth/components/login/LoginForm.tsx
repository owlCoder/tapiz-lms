import { useNamespace } from '../../../../i18n/useNamespace';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { Mail, Lock, QrCode, Key, User } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { loginSchema, type LoginFields } from "../../schemas/authSchemas";
import { useState, lazy, Suspense } from "react";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { BotCheck, type BotCheckStatus } from "../../bot-check";
import { AuthField } from "../layout/AuthField";
import { AuthHeading } from "../layout/AuthHeading";
import { PasswordField } from "../layout/PasswordField";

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
  const [tab, setTab] = useState<LoginTab>("password");
  const { register, handleSubmit } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
  });

  const onValid = (data: LoginFields) => onSubmit(data.email, data.password);
  const tabClass = (active: boolean) =>
    `flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold ${active ? "bg-ink-200 text-txt-1 shadow-(--tapiz-card-shadow)" : "text-txt-3 hover:text-txt-1"}`;

  return (
    <>
      <AuthHeading icon={<User size={22} />} title={t("login.title")} subtitle={t("login.subtitle")} />

      <div className="flex gap-1 rounded-xl bg-ink-300 p-1" role="tablist" aria-label={t("login.tabAria")}>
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
          <form className={`space-y-4 ${shake ? "login-shake" : ""}`} onSubmit={handleSubmit(onValid)}>
            <FormError message={error} />

            <AuthField id="login-email" label={t("forgotPassword.emailLabel")} icon={<Mail size={18} />}>
              <input id="login-email" type="email" className="input-field" autoComplete="username" placeholder={t("forgotPassword.emailPlaceholder")} {...register("email", { onChange: () => onErrorClear() })} />
            </AuthField>

            <PasswordField
              id="login-password"
              label={t("login.passwordLabel")}
              labelAside={<Link to="/forgot-password" className="auth-textlink">{t("forgotPassword.headline")}</Link>}
              autoComplete="current-password"
              {...register("password", { onChange: () => onErrorClear() })}
            />

            <BotCheck status={botStatus} onRetry={onBotRetry} />

            <Button type="submit" variant="primary" fullWidth size="lg" loading={loading} icon={<Lock size={16} />}>
              {loading ? t("login.loggingIn") : t("login.submit")}
            </Button>
          </form>
        </div>
      )}

      <p className="auth-switch">
        {t("login.noAccount")}
        <Link to="/register" className="auth-textlink"><User size={15} />{t("login.registerLink")}</Link>
      </p>
    </>
  );
}
