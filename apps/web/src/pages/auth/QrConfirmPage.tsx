import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Navigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { useAuth } from "../../features/auth/hooks/useAuth";

export default function QrConfirmPage() {
  const { isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  if (!isAuthenticated) return <Navigate to={`/login`} replace />;
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState<"confirming" | "success" | "error">("confirming");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) { setStatus("error"); setMessage("Nevažeći QR kod."); return; }
    authService.qrConfirm(token)
      .then(() => { setStatus("success"); setMessage("Prijava na drugom uređaju je uspešna!"); })
      .catch((err) => {
        const msg = err?.response?.data?.error;
        setStatus("error");
        setMessage(msg === "QR kod je već iskorišćen" ? "QR kod je već iskorišćen." : msg === "QR kod je istekao ili ne postoji" ? "QR kod je istekao. Generiši novi na desktopu." : "Greška pri potvrdi. Pokušajte ponovo.");
      });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--color-ink-100)" }}>
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-border p-8 flex flex-col items-center gap-5 text-center">
        {status === "confirming" && (
          <>
            <div className="w-12 h-12 rounded-full border-4 border-primary-200 border-t-primary-700 animate-spin" />
            <p className="text-gray-600 font-medium">Potvrđujem prijavu...</p>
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
              <p className="text-lg font-bold text-gray-900">Uspešno!</p>
              <p className="text-sm text-gray-500 mt-1">{message}</p>
            </div>
            <p className="text-xs text-gray-400">Možete zatvoriti ovu stranicu.</p>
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
              <p className="text-lg font-bold text-gray-900">Greška</p>
              <p className="text-sm text-gray-500 mt-1">{message}</p>
            </div>
            <button
              onClick={() => navigate(-1)}
              className="text-sm font-medium text-primary-700 hover:text-primary-800 transition-colors"
            >
              Nazad
            </button>
          </>
        )}
      </div>
    </div>
  );
}
