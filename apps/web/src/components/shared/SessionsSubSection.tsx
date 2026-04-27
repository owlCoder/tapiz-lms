// Prikaz aktivne sesije unutar podsekcije Bezbednost u Nalogu.
import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { jwtDecode } from "jwt-decode";
import { Shield, Clock, Monitor, Smartphone, Tablet, CheckCircle, ChevronLeft, X } from "../icons";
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
    <div className="space-y-5">
      {/* Back nav */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary-700 transition-colors"
      >
        <ChevronLeft size={13} />
        Nazad na Nalog
      </button>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">
          Aktivna sesija
        </h3>
        <p className="text-xs text-gray-400 leading-relaxed mb-4">
          Tapiz koristi JWT (JSON Web Token) za autentifikaciju. Token se čuva lokalno u pregledaču
          i važi do isteka prikazanog ispod. Serverska evidencija sesija nije primenjena.
        </p>

        {!currentSession ? (
          <div className="text-sm text-gray-400 text-center py-6">
            Podaci o sesiji nisu dostupni.
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            {/* Session header */}
            <div className="flex items-start gap-3 p-4 border-b border-gray-100">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                <DeviceIcon type={currentSession.deviceType} size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-gray-900">{currentSession.device}</p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Aktivna
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Prijavljen kao{" "}
                  <span className="font-medium text-gray-600">
                    {user?.firstName} {user?.lastName}
                  </span>
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <Clock size={11} />
                    Prijava: {formatRelativeTime(currentSession.issuedAt)}
                  </span>
                  <span className={`flex items-center gap-1 text-xs ${isExpiringSoon ? "text-amber-600" : "text-gray-500"}`}>
                    <CheckCircle size={11} />
                    {timeRemaining}
                  </span>
                </div>
              </div>
            </div>

            {/* Token details */}
            <div className="grid grid-cols-3 divide-x divide-gray-100">
              <div className="px-4 py-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">Rola</p>
                <p className="text-xs font-medium text-gray-700">
                  {user?.role === "assistant" ? "Nastavno osoblje" : "Student"}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">Prijava</p>
                <p className="text-xs font-medium text-gray-700">
                  {currentSession.issuedAt.toLocaleTimeString("sr-Latn", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-0.5">Istek</p>
                <p className="text-xs font-medium text-gray-700">
                  {currentSession.expiresAt.toLocaleDateString("sr-Latn", {
                    day: "numeric",
                    month: "short",
                  })}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Logout action */}
      <div className="rounded-xl border border-red-100 bg-white p-4">
        <div className="flex items-start gap-2 mb-3">
          <Shield size={14} className="text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-gray-800">Odjava sa ovog uređaja</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Lokalni token biće obrisan i bićete preusmereni na stranicu za prijavu.
            </p>
          </div>
        </div>

        {logoutState === "done" ? (
          <div className="flex items-center gap-2 text-sm text-emerald-700 font-medium">
            <CheckCircle size={14} className="text-emerald-500" />
            Odjava u toku...
          </div>
        ) : logoutState === "confirming" ? (
          <div className="flex items-center gap-2">
            <Button variant="danger" size="sm" onClick={handleLogout}>
              Potvrdi odjavu
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLogoutState("idle")}>
              Otkaži
            </Button>
          </div>
        ) : (
          <Button
            variant="outline-danger"
            size="sm"
            icon={<X size={14} />}
            onClick={() => setLogoutState("confirming")}
            loading={logoutState === "loading"}
          >
            Odjavi se
          </Button>
        )}
      </div>
    </div>
  );
}