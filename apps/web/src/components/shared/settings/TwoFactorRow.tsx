// Row showing two-factor authentication status with an enable/disable toggle.
import { useState, useEffect } from "react";
import apiClient from "../../../services/apiClient";
import { SRow, ErrBanner } from "./SettingsSection";
import { Shield } from "../../icons";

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
      className={`
        relative inline-flex items-center h-5 w-9 rounded-full transition-colors duration-200
        pointer-events-none
        ${enabled ? "bg-primary-500" : "bg-gray-200"}
      `}
    >
      <span
        className={`
          inline-block w-4 h-4 rounded-full bg-white shadow transition-transform duration-200
          ${enabled ? "translate-x-4.5" : "translate-x-0.5"}
        `}
      />
    </div>
  );

  return (
    <>
      <SRow
        icon={<Shield />}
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
