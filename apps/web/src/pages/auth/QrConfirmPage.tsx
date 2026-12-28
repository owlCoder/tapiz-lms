import { PageLoadingState } from "@/shared/components/ui/skeleton/PageLoadingState";
import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { authService } from "@tapizlabs/sdk/auth";
import { useNamespace } from "../../i18n/useNamespace";
import { PoweredBy } from "../../shared/components/ui/PoweredBy";
import { getApiErrorCode } from "../../shared/hooks/useApiError";
import { QrSignInQuestion } from "../../shared/components/ui/QrSignInQuestion";

export default function QrConfirmPage() {
  const { t } = useNamespace("auth");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState<"ask" | "confirming" | "success" | "error">(() => token ? "ask" : "error");
  const [message, setMessage] = useState(() => token ? "" : t("login.qr.confirmError"));

  // Only ever from the button: opening the link must not sign anybody in.
  const confirm = () => {
    setStatus("confirming");
    authService.qrConfirm(token)
      .then(() => { setStatus("success"); setMessage(t("login.qr.confirmSuccess")); })
      .catch((err) => {
        const code = getApiErrorCode(err);
        setStatus("error");
        if (code === "QR_CODE_ALREADY_USED") setMessage(t("login.qr.confirmUsed"));
        else if (code === "QR_CODE_NOT_FOUND") setMessage(t("login.qr.confirmExpired"));
        else setMessage(t("login.qr.confirmError"));
      });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--color-ink-100)" }}>
      <div className="w-full max-w-sm bg-ink-100 rounded-2xl shadow-lg border border-border p-8 flex flex-col items-center gap-5 text-center">
        {status === "ask" && (
          <QrSignInQuestion onConfirm={confirm} onCancel={() => navigate("/", { replace: true })} />
        )}
        {status === "confirming" && (
          <>
            <PageLoadingState size="compact" />
            <p className="text-txt-2 font-medium">{t("login.qr.confirming")}</p>
          </>
        )}
        {status === "success" && (
          <>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-good)" strokeWidth="2.5">
              <path d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <p className="text-lg font-bold text-txt-1">{t("login.qr.success")}</p>
              <p className="text-sm text-txt-2 mt-1">{message}</p>
            </div>
            <p className="text-xs text-txt-3">{t("login.qr.openOnPhone")}</p>
          </>
        )}
        {status === "error" && (
          <>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-warn)" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" />
            </svg>
            <div>
              <p className="text-lg font-bold text-txt-1">{t("login.errors.loginError")}</p>
              <p className="text-sm text-txt-2 mt-1">{message}</p>
            </div>
            <button
              onClick={() => navigate(-1)}
              className="text-sm font-medium text-primary-300 hover:text-primary-400 transition-colors"
            >
              {t("register.back")}
            </button>
          </>
        )}
        <div className="flex justify-center text-xs text-txt-2">
          <PoweredBy />
        </div>
      </div>
    </div>
  );
}
