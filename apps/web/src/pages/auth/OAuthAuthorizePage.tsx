import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AxiosError } from "axios";
import { useTranslation } from "react-i18next";
import { oauthService } from "@tapizlabs/sdk/oauth";
import { Button, Check, FormError, Mail, Moon, Hash, Shield, Sun, User, X } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { PoweredBy } from "../../shared/components/ui/PoweredBy";
import { useTheme } from "../../shared/hooks/useTheme";
import { useNamespace } from "../../i18n/useNamespace";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useAuth } from "../../features/auth";
import { POST_LOGIN_REDIRECT_KEY } from "../../features/auth/postLoginRedirect";

const authorizeQuerySchema = z.object({
  client_id:             z.string().min(1).max(100),
  redirect_uri:          z.string().url().max(500),
  state:                 z.string().max(500).optional(),
  scope:                 z.string().max(100).optional(),
  code_challenge:        z.string().regex(/^[A-Za-z0-9_-]{43,128}$/),
  code_challenge_method: z.literal("S256"),
});

/** Poznati first-party klijenti - prikazno ime na consent ekranu. */
const CLIENT_NAMES: Record<string, string> = {
  "tapiz-boards": "Tapiz Boards",
  "tapiz-whiteboard": "Tapiz Whiteboard",
};

export default function OAuthAuthorizePage() {
  const { t } = useNamespace("auth");
  const { t: tCommon } = useTranslation("common");
  const { theme, setTheme } = useTheme();
  const { isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [autoApproveFailed, setAutoApproveFailed] = useState(false);

  const params = useMemo(() => {
    const raw = Object.fromEntries(new URLSearchParams(location.search));
    const parsed = authorizeQuerySchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  }, [location.search]);

  // Bez sesije: zapamti ceo authorize URL pa vodi na login - posle prijave
  // login stranica vraća korisnika ovde sa netaknutim OAuth parametrima.
  useEffect(() => {
    if (!isLoading && !isAuthenticated && params) {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, location.pathname + location.search);
      navigate("/login", { replace: true });
    }
  }, [isLoading, isAuthenticated, params, location, navigate]);

  const clientName = params ? (CLIENT_NAMES[params.client_id] ?? params.client_id) : "";

  const handleApprove = useCallback(async () => {
    if (!params) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await oauthService.approve({
        client_id:             params.client_id,
        redirect_uri:          params.redirect_uri,
        state:                 params.state,
        scope:                 params.scope,
        code_challenge:        params.code_challenge,
        code_challenge_method: params.code_challenge_method,
      });
      const target = new URL(params.redirect_uri);
      target.searchParams.set("code", res.data.code);
      if (params.state) target.searchParams.set("state", params.state);
      window.location.replace(target.toString());
    } catch (err) {
      setSubmitting(false);
      setAutoApproveFailed(true);
      if (err instanceof AxiosError && err.response?.data?.error === "access_denied") {
        setError(t("oauth.errors.accountDeactivated"));
      } else if (err instanceof AxiosError && err.response?.status === 400) {
        setError(t("oauth.errors.invalidRequest"));
      } else {
        setError(t("oauth.errors.serverError"));
      }
    }
  }, [params, t]);

  // Svi Tapiz proizvodi su first-party klijenti (isti vlasnik oba kraja) -
  // čim postoji LMS sesija, odobri pristup odmah bez consent ekrana. Ekran
  // se i dalje renderuje (ispod) samo kao fallback ako auto-approve padne.
  // Ref (ne state) sprečava dupli poziv bez setState-a unutar samog efekta.
  const autoApproveAttempted = useRef(false);
  useEffect(() => {
    if (!isLoading && isAuthenticated && params && !autoApproveAttempted.current) {
      autoApproveAttempted.current = true;
      void handleApprove();
    }
  }, [isLoading, isAuthenticated, params, handleApprove]);

  if (isLoading || (!isAuthenticated && params) || (isAuthenticated && params && !autoApproveFailed)) return null;

  const handleDeny = () => {
    if (!params) return;
    const target = new URL(params.redirect_uri);
    target.searchParams.set("error", "access_denied");
    if (params.state) target.searchParams.set("state", params.state);
    window.location.replace(target.toString());
  };

  return (
    <>
      <SEOHead title="Autorizacija" description="Autorizacija pristupa Tapiz LMS nalogu." canonical="/oauth/authorize" noIndex />
      <div className="min-h-screen relative flex items-center justify-center bg-ink-100 px-6 py-12">
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="absolute top-4 right-4 bg-transparent p-2 text-txt-4 transition-colors duration-150 hover:text-txt-1"
          aria-label={tCommon("a11y.toggleTheme")}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center mb-4 text-txt-1">
              <EcosystemLogoMark variant="lms" size={48} tone="mono" />
            </div>
            <h1 className="font-editorial text-2xl text-txt-1">
              {t("oauth.title", { client: clientName })}
            </h1>
            <p className="text-sm text-txt-3 mt-2">{t("oauth.subtitle")}</p>
          </div>

          {!params ? (
            <div className="p-5" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
              <FormError message={t("oauth.errors.invalidRequest")} />
            </div>
          ) : (
            <div className="p-6" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
              <div className="flex items-center gap-2 mb-4">
                <Shield size={16} className="text-primary-300 shrink-0" />
                <span className="text-sm font-semibold text-txt-1">
                  {t("oauth.scopesIntro", { client: clientName })}
                </span>
              </div>
              <ul className="flex flex-col gap-2.5 mb-6">
                <li className="flex items-center gap-2.5 text-sm text-txt-2">
                  <User size={15} className="text-txt-4 shrink-0" /> {t("oauth.scopes.name")}
                </li>
                <li className="flex items-center gap-2.5 text-sm text-txt-2">
                  <Mail size={15} className="text-txt-4 shrink-0" /> {t("oauth.scopes.email")}
                </li>
                <li className="flex items-center gap-2.5 text-sm text-txt-2">
                  <Hash size={15} className="text-txt-4 shrink-0" /> {t("oauth.scopes.index")}
                </li>
              </ul>
              {user && (
                <p className="text-xs text-txt-4 mb-4">
                  {t("oauth.signedInAs", { name: `${user.firstName} ${user.lastName}` })}
                </p>
              )}
              <FormError message={error} />
              <div className="flex gap-3 mt-4">
                <Button
                  variant="outline-secondary"
                  fullWidth
                  icon={<X size={15} />}
                  onClick={handleDeny}
                  disabled={submitting}
                >
                  {t("oauth.deny")}
                </Button>
                <Button
                  fullWidth
                  icon={<Check size={15} />}
                  onClick={handleApprove}
                  loading={submitting}
                >
                  {t("oauth.allow")}
                </Button>
              </div>
            </div>
          )}

          <p className="mt-5 text-center text-xs text-txt-4">{t("oauth.note", { client: clientName })}</p>
          <div className="mt-4 flex justify-center text-xs text-txt-2">
            <PoweredBy />
          </div>
        </div>
      </div>
    </>
  );
}
