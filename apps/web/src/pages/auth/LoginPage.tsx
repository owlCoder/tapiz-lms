import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AxiosError } from "axios";
import { authService } from "../../services/authService";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { LogoMark } from "../../shared/components/icons";
import LoginForm from "../../features/auth/components/login/LoginForm";
import LoginLeftPanel from "../../features/auth/components/login/LoginLeftPanel";
import TwoFactorForm from "../../features/auth/components/login/TwoFactorForm";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [shake, setShake]     = useState(false);
  const [error, setError]     = useState("");

  const [twoFactorPending, setTwoFactorPending] = useState(false);
  const [twoFactorEmail, setTwoFactorEmail]     = useState("");
  const [twoFactorMethod, setTwoFactorMethod]   = useState<"email" | "totp">("email");

  const { login } = useAuth();
  const navigate = useNavigate();

  const triggerShake = (msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await authService.login(email, password);
      if (res.data.twoFactorRequired) {
        setTwoFactorPending(true);
        setTwoFactorEmail(res.data.email!);
        setTwoFactorMethod(res.data.twoFactorMethod ?? "email");
        setLoading(false);
        return;
      }
      login(res.data.token!, res.data.role!, res.data.firstName!, res.data.lastName!);
      navigate(res.data.role === "assistant" ? "/assistant" : "/dashboard", { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError;
      if (axiosErr.response) {
        const status = axiosErr.response.status;
        if (status === 401) triggerShake("Pogrešno korisnicko ime ili lozinka.");
        else if (status === 403) triggerShake("Nalog je deaktiviran. Kontaktirajte administratora.");
        else if (status === 429) triggerShake("Previše pokušaja. Pokušajte kasnije.");
        else triggerShake("Greška pri prijavi. Pokušajte ponovo.");
      } else if (axiosErr.request) {
        triggerShake("Server ne odgovara. Proverite internet konekciju.");
      } else {
        triggerShake("Došlo je do greške. Pokušajte ponovo.");
      }
      setLoading(false);
    }
  };

  const handle2FASubmit = async (code: string) => {
    if (code.length < 6) { triggerShake("Unesite kod"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await authService.verify2FA(twoFactorEmail, code);
      login(res.data.token!, res.data.role!, res.data.firstName!, res.data.lastName!);
      navigate(res.data.role === "assistant" ? "/assistant" : "/dashboard", { replace: true });
    } catch {
      triggerShake("Pogrešan ili istekao kod");
      setLoading(false);
    }
  };

  const handleBack = () => { setTwoFactorPending(false); setError(""); };

  return (
    <div className="min-h-screen flex" style={{background:"var(--color-ink-100)"}}>
      <LoginLeftPanel />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 lg:border-l lg:border-border" style={{background:"var(--color-ink-100)"}}>
        {!twoFactorPending && (
          <div className="lg:hidden mb-8 text-center" style={{ animation: "var(--animate-fade-in-down)" }}>
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3">
              <LogoMark bgClassName="fill-primary-700/80" size={50} />
            </div>
            <p className="text-sm font-semibold text-gray-900">Tapiz</p>
            <p className="text-xs text-gray-400">Fakultet tehnickih nauka, UNS</p>
          </div>
        )}
        <div className="w-full max-w-90" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "100ms" }}>
          {twoFactorPending ? (
            <TwoFactorForm
              email={twoFactorEmail}
              method={twoFactorMethod}
              loading={loading}
              error={error}
              shake={shake}
              onSubmit={handle2FASubmit}
              onBack={handleBack}
              onErrorClear={() => setError("")}
            />
          ) : (
            <LoginForm loading={loading} error={error} shake={shake} onSubmit={handleLogin} onErrorClear={() => setError("")} />
          )}
        </div>
      </div>
    </div>
  );
}
