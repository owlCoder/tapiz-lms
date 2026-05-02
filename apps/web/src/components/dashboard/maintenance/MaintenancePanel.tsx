import { useState, useEffect } from "react";
import { Shield, Clock, X, Ban, Check } from "../../../components/icons";
import { useMaintenance } from "../../../hooks/maintenance/useMaintenanceHook";

function pad(n: number) { return String(n).padStart(2, "0"); }

export function MaintenancePanel({ userId }: { userId: number }) {
  const { isActive, expiresAt, start, stop } = useMaintenance();
  const [duration, setDuration] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!isActive || !expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isActive, expiresAt]);

  const remM = Math.floor(remaining / 60_000);
  const remS = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="card p-6 flex flex-col items-center justify-center text-center">
      <div className="w-full max-w-lg">
        {/* Icon */}
        <div className={`flex justify-center mb-5`}>
          <div
            className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${isActive ? "bg-amber-100 text-amber-700" : "bg-primary-100 text-primary-700"
              }`}
          >
            {isActive ? (
              <span className="relative flex h-8 w-8">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-8 w-8 bg-amber-500" />
              </span>
            ) : (
              <Shield className="w-8 h-8" />
            )}
          </div>
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {isActive
            ? "Sistem je u režimu održavanja"
            : "Režim održavanja sistema"}
        </h2>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-6">
          {isActive
            ? "Trenutno je aktivan režim održavanja. Svi studenti i ostali korisnici vide stranicu sa obaveštenjem o nadogradnji. Vi i dalje imate potpuni pristup."
            : "Kada pokrenete režim održavanja, svi studenti i ostali korisnici biće preusmereni na stranicu „Sistem u nadogradnji“. Vi ćete i dalje moći normalno da radite."}
        </p>

        {isActive ? (
          <>
            {/* Active mode timer */}
            <div className="mb-6">
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-amber-100 text-amber-800">
                <Clock size={16} />
                <span className="text-sm font-mono font-bold">
                  Preostalo vreme: {pad(remM)}:{pad(remS)}
                </span>
              </div>
            </div>
            {isActive && <div className="mt-19" />}
            <button
              onClick={stop}
              className="w-full btn-danger justify-center! gap-2 py-3! rounded-xl!
              transition-all duration-200"
            >
              <Ban size={16} />
              Zaustavite režim održavanja
            </button>
          </>
        ) : confirm ? (
          <>
            <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
              <p className="text-sm text-gray-700">
                Potvrdite pokretanje režima održavanja u trajanju od{" "}
                <strong>{duration} minuta</strong>. Svi studenti i ostali korisnici biće odjavljeni.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { start(duration, userId); setConfirm(false); }}
                className="flex-1 btn-primary justify-center! gap-2 py-2.5! rounded-xl!"
              >
                <Check size={16} />
                Potvrda
              </button>
              <button
                onClick={() => setConfirm(false)}
                className="flex-1 btn-secondary justify-center! gap-2 py-2.5! rounded-xl!"
              >
                <X size={16} />

                Odustani
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Duration slider */}
            <div className="w-full space-y-2 mb-6">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Trajanje (minuta)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="flex-1 h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 accent-primary-600"
                />
                <span className="text-sm font-bold text-primary-700 w-12 text-right tabular-nums">
                  {duration} min
                </span>
              </div>
              <div className="flex justify-between text-[10px] text-gray-400 px-1">
                <span>1 min</span>
                <span>60 min</span>
              </div>
            </div>

            <button
              onClick={() => setConfirm(true)}
              className="w-full btn-primary justify-center! gap-2 py-3! rounded-xl!"
            >
              <Shield size={16} />
              Pokrenite režim održavanja
            </button>
          </>
        )}
      </div>
    </div>
  );
}