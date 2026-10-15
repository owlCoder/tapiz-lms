import { useEffect, useRef, useState } from "react";
import { authService } from "@tapizlabs/sdk/auth";
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { roleHome } from "../../../../utils/roleHome";
import { buildQrDataUrl } from "../../../../utils/qrDataUrl";
import type { UserRole } from "../../../../types/UserRole";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

const POLL_INTERVAL = 2000;
/** Waits before each retry when generating fails (cold API instance, cache reconnect). */
const GENERATE_RETRY_DELAYS_MS = [600, 1500];
const ALLOWED_ROLES = ["student", "assistant", "faculty_manager", "super_admin"];

type QrStatus = "loading" | "ready" | "scanned" | "expired" | "error";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const secondsUntil = (timestamp: number) => Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));

export default function QrLoginPanel() {
  const { t } = useNamespace("auth");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [status, setStatus] = useState<QrStatus>("loading");
  const [timeLeft, setTimeLeft] = useState(0);
  const tokenRef = useRef<string>("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Bumped by every stop/start/generate, so a response from a superseded request (a second
  // mount in StrictMode, a double click on regenerate, an unmount) is ignored instead of
  // starting a parallel countdown that nobody clears.
  const generationRef = useRef(0);
  // Refs mirror state/expiry so the visibilitychange handler (registered once) never reads stale values.
  const statusRef = useRef<QrStatus>("loading");
  const expiresAtRef = useRef(0);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const clearTimers = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const stopPolling = () => {
    generationRef.current += 1;
    clearTimers();
  };

  const expire = () => {
    stopPolling();
    setStatus("expired");
  };

  const startPolling = (token: string) => {
    clearTimers();
    const generation = ++generationRef.current;
    setTimeLeft(secondsUntil(expiresAtRef.current));

    // The countdown is derived from the expiry time, not decremented, so throttled background
    // timers never drift and the display can't run out before the server-side TTL does.
    timerRef.current = setInterval(() => {
      if (generationRef.current !== generation) return;
      const remaining = secondsUntil(expiresAtRef.current);
      setTimeLeft(remaining);
      if (remaining <= 0) expire();
    }, 1000);

    pollRef.current = setInterval(async () => {
      if (generationRef.current !== generation) return;
      try {
        const res = await authService.qrPoll(token);
        if (generationRef.current !== generation) return;
        const { status: s, token: jwt, role, firstName, lastName } = res.data;
        if (s === "confirmed" && jwt && role && firstName && lastName) {
          if (!ALLOWED_ROLES.includes(role)) { expire(); return; }
          stopPolling();
          setStatus("scanned");
          login(jwt, role as UserRole, firstName, lastName);
          navigate(roleHome(role), { replace: true });
        } else if (s === "expired") {
          expire();
        }
      } catch {
        // ignoriši mrežne greške - nastavljamo polling
      }
    }, POLL_INTERVAL);
  };

  const generate = async () => {
    stopPolling();
    const generation = generationRef.current;
    setStatus("loading");
    setQrDataUrl("");

    for (let attempt = 0; ; attempt++) {
      try {
        const res = await authService.qrGenerate();
        if (generationRef.current !== generation) return;
        const { token, expiresIn } = res.data;
        tokenRef.current = token;
        expiresAtRef.current = Date.now() + expiresIn * 1000;
        // URL koji mobilni otvara - sadrži samo token, ne ceo JWT
        const confirmUrl = `${window.location.origin}/qr-confirm?token=${token}`;
        setQrDataUrl(buildQrDataUrl(confirmUrl));
        setStatus("ready");
        startPolling(token);
        return;
      } catch {
        const delay = GENERATE_RETRY_DELAYS_MS[attempt];
        if (generationRef.current !== generation) return;
        if (delay === undefined) { setStatus("error"); return; }
        await wait(delay);
        if (generationRef.current !== generation) return;
      }
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    generate();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        // Only pause an active code; an in-flight generate must finish or the panel stays loading.
        if (statusRef.current === "ready") stopPolling();
        return;
      }
      // Resume polling for the same token when the tab becomes visible again;
      // without this the QR looks active but a confirmed scan never logs in.
      if (statusRef.current !== "ready" || pollRef.current) return;
      if (secondsUntil(expiresAtRef.current) > 0) startPolling(tokenRef.current);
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
      <p className="text-sm text-txt-2 dark:text-gray-400 text-center">
        {t("login.qr.scanInstruction")}
      </p>

      <div className="p-3 bg-white rounded-2xl shadow border border-gray-100 relative">
        {status === "loading" && (
          <div className="w-48"><PageLoadingState size="compact" /></div>
        )}
        {status === "ready" && qrDataUrl && (
          <img src={qrDataUrl} alt="QR" className="w-48 h-48 rounded-lg" />
        )}
        {status === "scanned" && (
          <div className="w-48 h-48 flex flex-col items-center justify-center gap-2 text-good">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M8 12l3 3 5-5" />
            </svg>
            <span className="text-sm font-medium">{t("login.qr.success")}</span>
          </div>
        )}
        {(status === "expired" || status === "error") && (
          <div className="w-48 h-48 flex flex-col items-center justify-center gap-2 text-txt-3">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" />
            </svg>
            <span className="text-xs text-center">{t(status === "error" ? "login.qr.generateError" : "login.qr.expired")}</span>
          </div>
        )}
        {status === "ready" && (
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-ink-100 border border-border rounded-full px-2 py-0.5 text-xs text-txt-3 shadow-sm">
            {timeLeft}s
          </div>
        )}
      </div>

      {(status === "expired" || status === "error") && (
        <button
          onClick={generate}
          className="text-sm font-medium text-primary-300 hover:text-primary-400 transition-colors"
        >
          {t("login.qr.regenerate")}
        </button>
      )}

      {status === "ready" && (
        <p className="text-xs text-txt-3 text-center">
          {t("login.qr.openOnPhone")}
        </p>
      )}
    </div>
  );
}
