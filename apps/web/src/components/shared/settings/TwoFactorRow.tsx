import { useState, useEffect } from "react";
import * as Icon from "../../icons";
import apiClient from "../../../services/apiClient";
import { SRow, ErrBanner } from "./SettingsSection";

export function TwoFactorRow() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
  
    useEffect(() => {
      apiClient.get<{ enabled: boolean }>("/auth/2fa-status")
        .then(r => setEnabled(r.data.enabled))
        .catch(() => setEnabled(false));
    }, []);
  
    const toggle = async () => {
      if (enabled === null || loading) return;
      setLoading(true);
      setError(null);
      try {
        await apiClient.post("/auth/toggle-2fa", { enabled: !enabled });
        setEnabled((prev: boolean | null) => prev !== null ? !prev : prev);
      } catch {
        setError("Greška pri promeni podešavanja");
      } finally { setLoading(false); }
    };
  
    const toggleEl = (
      <div
        className="relative inline-flex items-center h-5 w-9 rounded-full transition-colors duration-200"
        style={{
          background: enabled ? "var(--s-accent)" : "var(--s-border)",
          opacity: enabled === null || loading ? 0.5 : 1,
          cursor: enabled === null || loading ? "not-allowed" : "pointer",
        }}
      >
        <span
          className="inline-block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200"
          style={{ transform: enabled ? "translateX(18px)" : "translateX(2px)" }}
        />
      </div>
    );
  
    return (
      <>
        <SRow
          icon=
          {<Icon.Shield />}
          label="Dvofaktorska autentifikacija"
          desc="Svaki put pri prijavi biće poslat verifikacioni kod na vaš email. Ako kod nije vidljiv u primljenim porukama, proverite Spam folder."
          right={toggleEl}
          onClick={toggle}
          disabled={enabled === null || loading}
        />
        {error && <ErrBanner msg={error} />}
      </>
    );
}