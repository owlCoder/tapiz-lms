import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Navigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { useNamespace } from "../../i18n/useNamespace";

export default function QrConfirmPage() {
  const { isAuthenticated } = useAuth();
  const { t } = useNamespace("auth");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState<"confirming" | "success" | "error">("confirming");
  const [message, setMessage] = useState("");

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  useEffect(() => {
    if (!token) { setStatus("error"); setMessage(t("login.qr.confirmError")); return; }
    authService.qrConfirm(token)
      .then(() => { setStatus("success"); setMessage(t("login.qr.confirmSuccess")); })
      .catch((err) => {
        const msg = err?.response?.data?.error;
        setStatus("error");
        if (msg === "QR kod je već iskorišćen") setMessage(t("login.qr.confirmUsed"));
        else if (msg === "QR kod je istekao ili ne postoji") setMessage(t("login.qr.confirmExpired"));
        else setMessage(t("login.qr.confirmError"));
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--color-ink-100)" }}>
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-border p-8 flex flex-col items-center gap-5 text-center">
        {status === "confirming" && (
          <>
            <div className="w-12 h-12 rounded-full border-4 border-primary-200 border-t-primary-700 animate-spin" />
            <p className="text-gray-600 font-medium">{t("login.qr.confirming")}</p>
          </>
        )}
        {status === "success" && (
          <>
            <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{t("login.qr.success")}</p>
              <p className="text-sm text-gray-500 mt-1">{message}</p>
            </div>
            <p className="text-xs text-gray-400">{t("login.qr.openOnPhone")}</p>
          </>
        )}
        {status === "error" && (
          <>
            <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" />
              </svg>
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{t("login.errors.loginError")}</p>
              <p className="text-sm text-gray-500 mt-1">{message}</p>
            </div>
            <button
              onClick={() => navigate(-1)}
              className="text-sm font-medium text-primary-700 hover:text-primary-800 transition-colors"
            >
              {t("register.back")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
