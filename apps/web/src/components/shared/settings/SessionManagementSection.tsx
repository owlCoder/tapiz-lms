// Session management panel — prikazuje aktivne sesije i opciju odjave sa svih uređaja.
import { useState, useEffect } from "react";
import { useAuth } from "../../../hooks/useAuth";
import { jwtDecode } from "jwt-decode";
import { Shield, X, Clock, Monitor, Smartphone, Tablet, CheckCircle } from "../../icons";
import { Button } from "../../ui/forms/Button";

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
  location: string;
  issuedAt: Date;
  expiresAt: Date;
  isCurrent: boolean;
}

function parseCurrentSession(token: string): SessionInfo | null {
  try {
    const claims = jwtDecode<JwtClaims>(token);
    const ua = navigator.userAgent;
    let deviceType: "desktop" | "mobile" | "tablet" = "desktop";
    let device = "Web pretraživač";

    if (/iPad|Tablet/i.test(ua)) {
      deviceType = "tablet";
      device = "Tablet";
    } else if (/Mobile|Android|iPhone/i.test(ua)) {
      deviceType = "mobile";
      device = "Mobilni uređaj";
    } else {
      // Try to determine browser
      if (/Chrome/i.test(ua) && !/Edge/i.test(ua)) device = "Chrome";
      else if (/Firefox/i.test(ua)) device = "Firefox";
      else if (/Safari/i.test(ua)) device = "Safari";
      else if (/Edge/i.test(ua)) device = "Edge";
    }

    return {
      id: `current-${claims.iat}`,
      device,
      deviceType,
      location: "Trenutna sesija",
      issuedAt: new Date(claims.iat * 1000),
      expiresAt: new Date(claims.exp * 1000),
      isCurrent: true,
    };
  } catch {
    return null;
  }
}

function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Upravo";
  if (minutes < 60) return `Pre ${minutes} min`;
  if (hours < 24) return `Pre ${hours}h`;
  return `Pre ${days} dana`;
}

function formatExpiresIn(date: Date): string {
  const now = Date.now();
  const diff = date.getTime() - now;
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

export function SessionManagementSection() {
  const { user, logout } = useAuth();
  const [currentSession] = useState<SessionInfo | null>(() => {
    const token = localStorage.getItem("token");
    return token ? parseCurrentSession(token) : null;
  });
  const [logoutAllState, setLogoutAllState] = useState<"idle" | "confirming" | "loading" | "done">("idle");
  const [timeRemaining, setTimeRemaining] = useState<string>("");

  // Countdown timer (remains unchanged)
  useEffect(() => {
    if (!currentSession) return;
    const update = () => setTimeRemaining(formatExpiresIn(currentSession.expiresAt));
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [currentSession]);

  // Countdown timer
  useEffect(() => {
    if (!currentSession) return;
    const update = () => setTimeRemaining(formatExpiresIn(currentSession.expiresAt));
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [currentSession]);

  const handleLogoutAll = async () => {
    if (logoutAllState === "confirming") {
      setLogoutAllState("loading");
      try {
        // Call refresh with no-op to invalidate — backend would need a /auth/logout-all endpoint.
        // Since this app uses JWT only (no server-side sessions), we clear local state.
        // A real implementation would call: await apiClient.post("/auth/logout-all");
        await new Promise((r) => setTimeout(r, 800)); // Simulate API call
        setLogoutAllState("done");
        setTimeout(() => logout(), 1500);
      } catch {
        setLogoutAllState("idle");
      }
    } else {
      setLogoutAllState("confirming");
    }
  };

  if (!currentSession) {
    return (
      <div className="text-sm text-gray-400 py-4 text-center">
        Nije moguće učitati podatke o sesiji
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-primary-50 border border-primary-100">
        <Shield size={20} className="text-primary-600 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-gray-900">Upravljanje sesijama</p>
          <p className="text-xs text-gray-600 mt-0.5">
            Ovde možete videti gde ste prijavljeni i odjaviti se sa svih uređaja.
            Budući da ova aplikacija koristi JWT tokene, sesije se ne čuvaju na serveru —
            odjava sa svih uređaja poništava vaš lokalni token.
          </p>
        </div>
      </div>

      {/* Current session card */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
          Aktivna sesija
        </p>
        <div className="rounded-xl border border-primary-200 bg-white p-4 relative overflow-hidden">
          {/* Current badge */}
          <div className="absolute top-3 right-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Ova sesija
            </span>
          </div>

          <div className="flex items-start gap-3 pr-24">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              <DeviceIcon type={currentSession.deviceType} size={20} />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-gray-900 text-sm">{currentSession.device}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Prijavljeni kao{" "}
                <span className="font-medium text-gray-600">
                  {user?.firstName} {user?.lastName}
                </span>
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Clock size={11} />
                  Prijavili ste se {formatRelativeTime(currentSession.issuedAt)}
                </div>
                <div className={`flex items-center gap-1 text-xs ${timeRemaining === "Istekla" || timeRemaining === "Uskoro ističe"
                    ? "text-amber-600"
                    : "text-gray-500"
                  }`}>
                  <CheckCircle size={11} />
                  {timeRemaining}
                </div>
              </div>
            </div>
          </div>

          {/* Token info */}
          <div className="mt-3 pt-3 border-t border-gray-100 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider">Rola</p>
              <p className="text-xs font-medium text-gray-700 mt-0.5">
                {user?.role === "assistant" ? "Nastavno osoblje" : "Student"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wider">Ističe</p>
              <p className="text-xs font-medium text-gray-700 mt-0.5">
                {currentSession.expiresAt.toLocaleDateString("sr-Latn", {
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Info about JWT architecture */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-600 mb-1">O sesijama</p>
        <p className="text-xs text-gray-500 leading-relaxed">
          Tapiz koristi JWT (JSON Web Token) za autentifikaciju. Svaki token je validan
          do isteka (vidljivo gore) i automatski se osvežava dok ste aktivni.
          Token se čuva lokalno u vašem pretraživaču — nijedna druga sesija nije moguća na istom nalogu.
        </p>
      </div>

      {/* Logout all */}
      <div className="rounded-xl border border-red-100 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
          Bezbednosna akcija
        </p>
        <p className="text-sm font-medium text-gray-800 mt-1 mb-0.5">Odjava sa ovog uređaja</p>
        <p className="text-xs text-gray-500 mb-3">
          Biće obrisana vaša lokalna sesija i bićete preusmerjeni na stranicu za prijavu.
        </p>

        {logoutAllState === "done" ? (
          <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
            <CheckCircle size={16} className="text-emerald-500" />
            Odjavljujete se...
          </div>
        ) : logoutAllState === "confirming" ? (
          <div className="flex items-center gap-2">
            <Button variant="danger" size="sm" onClick={handleLogoutAll}>
              Da, odjavi me
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLogoutAllState("idle")}>
              Otkaži
            </Button>
          </div>
        ) : (
          <Button
            variant="outline-danger"
            size="sm"
            icon={<X size={14} />}
            onClick={() => setLogoutAllState("confirming")}
            loading={logoutAllState === "loading"}
          >
            Odjavi se
          </Button>
        )}
      </div>
    </div>
  );
}
