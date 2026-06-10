import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode-generator";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { roleHome } from "../../../../utils/roleHome";
import type { UserRole } from "../../../../types/UserRole";

const POLL_INTERVAL = 2000;

function buildQrDataUrl(text: string): string {
  const qr = QRCode(0, "M");
  qr.addData(text);
  qr.make();
  const cellSize = 5, margin = cellSize * 2;
  const size = qr.getModuleCount() * cellSize + margin * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context is not available");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000000";
  for (let row = 0; row < qr.getModuleCount(); row++)
    for (let col = 0; col < qr.getModuleCount(); col++)
      if (qr.isDark(row, col))
        ctx.fillRect(margin + col * cellSize, margin + row * cellSize, cellSize, cellSize);
  return canvas.toDataURL();
}

export default function QrLoginPanel() {
  const { t } = useNamespace("auth");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "scanned" | "expired">("loading");
  const [timeLeft, setTimeLeft] = useState(120);
  const tokenRef = useRef<string>("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Refs mirror state/expiry so the visibilitychange handler (registered once) never reads stale values.
  const statusRef = useRef<typeof status>("loading");
  const expiresAtRef = useRef(0);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const startPolling = (token: string, expiresIn: number) => {
    setTimeLeft(expiresIn);
    expiresAtRef.current = Date.now() + expiresIn * 1000;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { stopPolling(); setStatus("expired"); return 0; }
        return t - 1;
      });
    }, 1000);

    pollRef.current = setInterval(async () => {
      try {
        const res = await authService.qrPoll(token);
        const { status: s, token: jwt, role, firstName, lastName } = res.data;
        if (s === "confirmed" && jwt && role && firstName && lastName) {
          if (!["student", "assistant", "faculty_manager", "super_admin"].includes(role)) {
            stopPolling();
            setStatus("expired");
            return;
          }
          stopPolling();
          setStatus("scanned");
          login(jwt, role as UserRole, firstName, lastName);
          navigate(roleHome(role), { replace: true });
        } else if (s === "expired") {
          stopPolling();
          setStatus("expired");
        }
      } catch {
        // ignoriši mrežne greške — nastavljamo polling
      }
    }, POLL_INTERVAL);
  };

  const generate = async () => {
    stopPolling();
    setStatus("loading");
    setQrDataUrl("");
    try {
      const res = await authService.qrGenerate();
      const { token, expiresIn } = res.data;
      tokenRef.current = token;
      // URL koji mobilni otvara — sadrži samo token, ne ceo JWT
      const confirmUrl = `${window.location.origin}/qr-confirm?token=${token}`;
      setQrDataUrl(buildQrDataUrl(confirmUrl));
      setStatus("ready");
      startPolling(token, expiresIn);
    } catch {
      setStatus("expired");
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    generate();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopPolling();
        return;
      }
      // Resume polling for the same token when the tab becomes visible again;
      // without this the QR looks active but a confirmed scan never logs in.
      if (statusRef.current !== "ready" || pollRef.current) return;
      const remaining = Math.floor((expiresAtRef.current - Date.now()) / 1000);
      if (remaining > 0) startPolling(tokenRef.current, remaining);
      else setStatus("expired");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
        {t("login.qr.scanInstruction")}
      </p>

      <div className="p-3 bg-white rounded-2xl shadow border border-gray-100 relative">
        {status === "loading" && (
          <div className="w-48 h-48 bg-gray-100 rounded-xl animate-pulse" />
        )}
        {status === "ready" && qrDataUrl && (
          <img src={qrDataUrl} alt="QR" className="w-48 h-48 rounded-lg" />
        )}
        {status === "scanned" && (
          <div className="w-48 h-48 flex flex-col items-center justify-center gap-2 text-green-600">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M8 12l3 3 5-5" />
            </svg>
            <span className="text-sm font-medium">{t("login.qr.success")}</span>
          </div>
        )}
        {status === "expired" && (
          <div className="w-48 h-48 flex flex-col items-center justify-center gap-2 text-gray-400">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" />
            </svg>
            <span className="text-xs text-center">{t("login.qr.expired")}</span>
          </div>
        )}
        {status === "ready" && (
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white border border-gray-200 rounded-full px-2 py-0.5 text-xs text-gray-400 shadow-sm">
            {timeLeft}s
          </div>
        )}
      </div>

      {status === "expired" && (
        <button
          onClick={generate}
          className="text-sm font-medium text-primary-700 hover:text-primary-800 transition-colors"
        >
          {t("login.qr.regenerate")}
        </button>
      )}

      {status === "ready" && (
        <p className="text-xs text-gray-400 text-center">
          {t("login.qr.openOnPhone")}
        </p>
      )}
    </div>
  );
}
