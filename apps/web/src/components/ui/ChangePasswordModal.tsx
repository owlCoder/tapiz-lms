import { useState } from "react";
import { createPortal } from "react-dom";
import { Spinner } from "./Spinner";

interface ChangePasswordModalProps {
  onClose: () => void;
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}

export function ChangePasswordModal({ onClose, onSubmit }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    if (newPassword.length < 6) {
      setError("Nova lozinka mora imati najmanje 6 karaktera");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Lozinke se ne poklapaju");
      return;
    }
    setLoading(true);
    try {
      await onSubmit(currentPassword, newPassword);
      setSuccess(true);
      setTimeout(onClose, 1500);
    } catch (err: unknown) {
      const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? "Greška pri promeni lozinke");
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-center w-12 h-12 bg-primary-50 rounded-xl mb-4 mx-auto">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-primary-700">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <h3 className="text-base font-semibold text-gray-900 text-center mb-1">Promena lozinke</h3>
        <p className="text-xs text-gray-400 text-center mb-5">Unesite trenutnu i novu lozinku</p>

        {success ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <p className="text-sm font-medium text-emerald-700">Lozinka je uspešno promenjena!</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Trenutna lozinka</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nova lozinka</label>
              <input
                type="password"
                className="input-field"
                placeholder="Minimum 6 karaktera"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Potvrdi novu lozinku</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <div className="flex gap-2 pt-1">
              <button onClick={onClose} disabled={loading} className="btn-secondary flex-1 py-2">
                Odustani
              </button>
              <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1 py-2">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Spinner size={14} />
                    Čuvanje...
                  </span>
                ) : (
                  "Sačuvaj"
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
