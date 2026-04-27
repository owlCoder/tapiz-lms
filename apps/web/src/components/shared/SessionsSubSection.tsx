// Prikaz aktivne sesije unutar podsekcije Bezbednost u Nalogu.
import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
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
      deviceType = "tablet";
      device = "Tablet";
    } else if (/Mobile|Android|iPhone/i.test(ua)) {
      deviceType = "mobile";
      device = "Mobilni uređaj";
    } else {
      if (/Chrome/i.test(ua) && !/Edge/i.test(ua)) device = "Chrome";
      else if (/Firefox/i.test(ua)) device = "Firefox";
      else if (/Safari/i.test(ua)) device = "Safari";
      else if (/Edge/i.test(ua)) device = "Edge";
    }

    return {
      id: `current-${claims.iat}`,
      device,
      deviceType,
      issuedAt: new Date(claims.iat * 1000),
      expiresAt: new Date(claims.exp * 1000),
    };
  } catch {
    return null;
  }
}

function formatRelativeTime(date: Date): string {
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "Upravo";
  if (minutes < 60) return `Pre ${minutes} min`;
  if (hours < 24) return `Pre ${hours}h`;
  return `Pre ${days} dana`;
}

function formatExpiresIn(date: Date): string {
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return "Istekla";
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (hours < 1) return "Uskoro ističe";
  if (hours < 24) return `Ističe za ${hours}h`;
  return `Ističe za ${days} dana`;
}

function DeviceIcon({ type, size = 16 }: { type: "desktop" | "mobile" | "tablet"; size?: number }) {
  if (type === "mobile") return <Smartphone size={size} className="text-gray-500" />;
  if (type === "tablet") return <Tablet size={size} className="text-gray-500" />;
  return <Monitor size={size} className="text-gray-500" />;
}

interface Props {
  onBack: () => void;
}

export function SessionsSubSection({ onBack }: Props) {
  const { user, logout } = useAuth();
  const [currentSession] = useState<SessionInfo | null>(() => {
    const token = localStorage.getItem("token");
    return token ? parseCurrentSession(token) : null;
  });
  const [logoutState, setLogoutState] = useState<"idle" | "confirming" | "loading" | "done">("idle");
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  useEffect(() => {
    if (!currentSession) return;
    const update = () => setTimeRemaining(formatExpiresIn(currentSession.expiresAt));
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [currentSession]);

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

  const isExpiringSoon = timeRemaining === "Istekla" || timeRemaining === "Uskoro ističe";

  return (
    <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Header */}
      <h3 className="text-sm font-semibold" style={{ color: "var(--s-text)" }}>
        Aktivna sesija
      </h3>

      {/* Informativni blok sa ikonicom */}
      <div className="flex items-center gap-3 mb-5 px-1">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-primary-600 bg-primary-100">
          <Shield size={20} />
        </div>
        <p className="text-xs leading-relaxed" style={{ color: "var(--s-muted)" }}>
          Tapiz koristi JSON Web Token za autentifikaciju. Token se čuva i važi do isteka prikazanog ispod.
        </p>
      </div>

      {/* Podaci o sesiji */}
      {!currentSession ? (
        <div className="text-sm text-center py-6" style={{ color: "var(--s-muted)" }}>
          Podaci o sesiji nisu dostupni.
        </div>
      ) : (
        <div className="rounded-xl border border-primary-50 bg-white overflow-hidden">
          {/* Red sa uređajem i statusom */}
          <div className="flex items-start gap-3 p-4 border-b border-gray-100">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              <DeviceIcon type={currentSession.deviceType} size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium" style={{ color: "var(--s-text)" }}>
                  {currentSession.device}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-200 shrink-0">
                  Aktivna
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: "var(--s-muted)" }}>
                Prijavljeni ste kao{" "}
                <span className="font-medium" style={{ color: "var(--s-text)" }}>
                  {user?.firstName} {user?.lastName}
                </span>
              </p>
            </div>
          </div>

          {/* Vremenske informacije */}
          <div className="grid grid-cols-3">
            <div className="px-4 py-3 border-r border-gray-100">
              <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--s-muted)" }}>
                Prijava
              </p>
              <div className="flex items-center gap-1">
                <Clock size={11} className="text-gray-400" />
                <span className="text-xs font-medium" style={{ color: "var(--s-text)" }}>
                  {formatRelativeTime(currentSession.issuedAt)} ({currentSession.issuedAt.toLocaleTimeString("sr-Latn", { hour: "2-digit", minute: "2-digit" })})
                </span>
              </div>
            </div>
            <div className="px-4 py-3 border-r border-gray-100">
              <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--s-muted)" }}>
                Istek tokena
              </p>
              <div className={`flex items-center gap-1 ${isExpiringSoon ? "text-amber-600" : ""}`}>
                <Clock size={11} />
                <span className="text-xs font-medium">
                  {timeRemaining}
                </span>
              </div>
              <p className="text-[10px] mt-0.5" style={{ color: "var(--s-muted)" }}>
                {currentSession.expiresAt.toLocaleDateString("sr-Latn", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider mb-0.5" style={{ color: "var(--s-muted)" }}>
                Uloga
              </p>
              <span className="text-xs font-medium" style={{ color: "var(--s-text)" }}>
                {user?.role === "assistant" ? "Nastavno osoblje" : "Student"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Odjava */}
      <div className="pt-2">
        <div className="flex items-start gap-3 mb-4 px-1">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-red-500 bg-red-50">
            <LogOut size={20} />
          </div>
          <div>
            <p className="text-sm font-medium" style={{ color: "var(--s-text)" }}>
              Odjava sa ovog uređaja
            </p>
            <p className="text-xs" style={{ color: "var(--s-muted)" }}>
              Lokalni token biće obrisan i bićete preusmereni na stranicu za prijavu.
            </p>
          </div>
        </div>

        {/* Dugmad – slično PasswordChangeForm */}
        {logoutState === "done" ? (
          <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium px-1">
            <CheckCircle size={16} className="text-emerald-500" />
            Odjava u toku...
          </div>
        ) : (
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" fullWidth icon={<X size={16} />} onClick={onBack}>
              Odustani
            </Button>
            {logoutState === "confirming" ? (
              <>
                <Button variant="danger" fullWidth onClick={handleLogout}>
                <LogOut size={16} />
                  Potvrda odjave
                </Button>
              </>
            ) : (
              <Button
                variant="danger"
                fullWidth
                icon={<LogOut size={16} />}
                onClick={handleLogout}
                loading={logoutState === "loading"}
              >
                Odjava
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}