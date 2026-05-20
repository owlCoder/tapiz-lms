// Prikaz aktivne sesije unutar podsekcije Bezbednost u Nalogu.
import { useState, useEffect } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { jwtDecode } from "jwt-decode";
import { Shield, Clock, Monitor, Smartphone, Tablet, CheckCircle, X, LogOut } from "../icons";
import { Button } from "../ui/forms/Button";

interface JwtClaims {
  sub: number;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  exp: number;
  iat: number;
}

interface SessionInfo {
  id: string;
  device: string;
  deviceType: "desktop" | "mobile" | "tablet";
  issuedAt: Date;
  expiresAt: Date;
}

function parseCurrentSession(token: string): SessionInfo | null {
  try {
    const claims = jwtDecode<JwtClaims>(token);
    const ua = navigator.userAgent;
    let deviceType: "desktop" | "mobile" | "tablet" = "desktop";
    let device = "Web pregledač";
    if (/iPad|Tablet/i.test(ua)) {
      deviceType = "tablet"; device = "__tablet__";
    } else if (/Mobile|Android|iPhone/i.test(ua)) {
      deviceType = "mobile"; device = "__mobile__";
    } else {
      if (/Chrome/i.test(ua) && !/Edge/i.test(ua)) device = "Chrome";
      else if (/Firefox/i.test(ua)) device = "Firefox";
      else if (/Safari/i.test(ua)) device = "Safari";
      else if (/Edge/i.test(ua)) device = "Edge";
    }
    return { id: `current-${claims.iat}`, device, deviceType, issuedAt: new Date(claims.iat * 1000), expiresAt: new Date(claims.exp * 1000) };
  } catch {
    return null;
  }
}

type TFn = (key: string, opts?: Record<string, unknown>) => string;

function formatRelativeTime(date: Date, t: TFn): string {
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return t("shared.timeJustNow");
  if (minutes < 60) return t("shared.timeMinAgo", { count: minutes });
  if (hours < 24) return t("shared.timeHoursAgo", { count: hours });
  return t("shared.timeDaysAgo", { count: days });
}

function formatExpiresIn(date: Date, t: TFn): string {
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return t("shared.timeExpired");
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (hours < 1) return t("shared.timeExpiringSoon");
  if (hours < 24) return t("shared.timeExpiresInHours", { count: hours });
  return t("shared.timeExpiresInDays", { count: days });
}

function DeviceIcon({ type, size = 16 }: { type: "desktop" | "mobile" | "tablet"; size?: number }) {
  if (type === "mobile") return <Smartphone size={size} />;
  if (type === "tablet") return <Tablet size={size} />;
  return <Monitor size={size} />;
}

interface Props {
  onBack: () => void;
}

const CELL_STYLE: React.CSSProperties = {
  padding: "10px 14px",
  borderRight: "1px solid var(--color-border)",
};

export function SessionsSubSection({ onBack }: Props) {
  const { t } = useNamespace("misc");
  const { user, logout } = useAuth();
  const [currentSession] = useState<SessionInfo | null>(() => {
    const token = localStorage.getItem("token");
    return token ? parseCurrentSession(token) : null;
  });
  const [logoutState, setLogoutState] = useState<"idle" | "confirming" | "loading" | "done">("idle");
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  useEffect(() => {
    if (!currentSession) return;
    const update = () => setTimeRemaining(formatExpiresIn(currentSession.expiresAt, t));
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [currentSession, t]);

  const handleLogout = async () => {
    if (logoutState === "confirming") {
      setLogoutState("loading");
      try {
        await new Promise((r) => setTimeout(r, 800));
        setLogoutState("done");
        setTimeout(() => logout(), 1500);
      } catch {
        setLogoutState("idle");
      }
    } else {
      setLogoutState("confirming");
    }
  };

  const isExpiringSoon = timeRemaining === t("shared.timeExpired") || timeRemaining === t("shared.timeExpiringSoon");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div className="kicker" style={{ color: "var(--color-primary-300)" }}>
        {t("shared.securityHeader")}
      </div>

      {/* Info block */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{
          width: 36,
          height: 36,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          background: "rgba(94,231,255,0.08)",
          border: "1px solid rgba(94,231,255,0.2)",
          color: "var(--color-primary-300)",
        }}>
          <Shield size={18} />
        </div>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.6 }}>
          {t("shared.jwtDesc")}
        </p>
      </div>

      {/* Session box */}
      {!currentSession ? (
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-3)", textAlign: "center", padding: "24px 0" }}>
          {t("shared.sessionUnavailable")}
        </div>
      ) : (
        <div style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          {/* Device row */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{
              width: 36,
              height: 36,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
              background: "var(--color-ink-400)",
              border: "1px solid var(--color-border-hi)",
              color: "var(--color-txt-2)",
            }}>
              <DeviceIcon type={currentSession.deviceType} size={18} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-txt-1)" }}>
                  {currentSession.device === "__tablet__" ? t("shared.deviceTablet") : currentSession.device === "__mobile__" ? t("shared.deviceMobile") : currentSession.device}
                </span>
                <span className="kicker" style={{ color: "var(--color-good)", flexShrink: 0 }}>
                  {t("shared.sessionActive")}
                </span>
              </div>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", marginTop: 2 }}>
                {t("shared.loginAs")}{" "}
                <span style={{ color: "var(--color-txt-1)", fontWeight: 600 }}>
                  {user?.firstName} {user?.lastName}
                </span>
              </p>
            </div>
          </div>

          {/* Time grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
            <div style={CELL_STYLE}>
              <div className="kicker" style={{ color: "var(--color-txt-4)", marginBottom: 4 }}>{t("shared.loginLabel")}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Clock size={10} style={{ color: "var(--color-txt-4)" }} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-2)" }}>
                  {formatRelativeTime(currentSession.issuedAt, t)}
                </span>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)", marginTop: 2 }}>
                {currentSession.issuedAt.toLocaleTimeString("sr-Latn", { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <div style={CELL_STYLE}>
              <div className="kicker" style={{ color: "var(--color-txt-4)", marginBottom: 4 }}>{t("shared.tokenExpiry")}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <Clock size={10} style={{ color: isExpiringSoon ? "var(--color-warn)" : "var(--color-txt-4)" }} />
                <span style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  color: isExpiringSoon ? "var(--color-warn)" : "var(--color-txt-2)",
                  fontWeight: isExpiringSoon ? 600 : 400,
                }}>
                  {timeRemaining}
                </span>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--color-txt-4)", marginTop: 2 }}>
                {currentSession.expiresAt.toLocaleDateString("sr-Latn", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <div style={{ padding: "10px 14px" }}>
              <div className="kicker" style={{ color: "var(--color-txt-4)", marginBottom: 4 }}>{t("shared.roleLabel")}</div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-2)" }}>
                {user?.role === "assistant" ? t("shared.roleAssistant") : t("shared.roleStudent")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Logout section */}
      <div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 16 }}>
          <div style={{
            width: 36,
            height: 36,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            background: "rgba(255,122,77,0.08)",
            border: "1px solid rgba(255,122,77,0.3)",
            color: "var(--color-warn)",
          }}>
            <LogOut size={18} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--color-txt-1)", marginBottom: 2 }}>
              {t("shared.logoutTitle")}
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)", lineHeight: 1.5 }}>
              {t("shared.logoutDesc")}
            </div>
          </div>
        </div>

        {logoutState === "done" ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-good)" }}>
            <CheckCircle size={14} /> {t("shared.logoutInProgress")}
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" fullWidth icon={<X size={16} />} onClick={onBack}>
              {t("shared.logoutCancel")}
            </Button>
            {logoutState === "confirming" ? (
              <Button variant="danger" fullWidth onClick={handleLogout}>
                <LogOut size={16} /> {t("shared.logoutConfirm")}
              </Button>
            ) : (
              <Button
                variant="danger"
                fullWidth
                icon={<LogOut size={16} />}
                onClick={handleLogout}
                loading={logoutState === "loading"}
              >
                {t("shared.logout")}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
