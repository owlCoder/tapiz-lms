// Full-screen maintenance mode page shown to non-activating users.
import { useEffect, useState } from "react";
import { LogoMark } from "../../components/icons";
import { useMaintenance } from "../../hooks/maintance/useMaintanceHook";

function pad(n: number) { return String(n).padStart(2, "0"); }

const dtn = Date.now();

function Countdown({ expiresAt }: { expiresAt: number }) {
  const [remaining, setRemaining] = useState(Math.max(0, expiresAt - dtn));

  useEffect(() => {
    const id = setInterval(() => setRemaining(Math.max(0, expiresAt - dtn)), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const m = Math.floor(remaining / 60_000);
  const s = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="flex items-center justify-center gap-2 mt-2">
      <div className="bg-white/10 rounded-xl px-4 py-2 text-center">
        <span className="text-2xl font-bold font-mono text-white">{pad(m)}</span>
        <p className="text-[10px] text-white/60 mt-0.5">min</p>
      </div>
      <span className="text-xl text-white/50 font-bold mb-4">:</span>
      <div className="bg-white/10 rounded-xl px-4 py-2 text-center">
        <span className="text-2xl font-bold font-mono text-white">{pad(s)}</span>
        <p className="text-[10px] text-white/60 mt-0.5">sek</p>
      </div>
    </div>
  );
}

export default function MaintenancePage() {
  const { expiresAt } = useMaintenance();

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
      style={{ background: "linear-gradient(135deg, var(--color-primary-900,#1e1b4b) 0%, var(--color-primary-700,#4338ca) 100%)" }}
    >
      {/* Decorative blobs */}
      <div className="absolute top-0 left-0 w-64 h-64 rounded-full opacity-10 bg-white -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-10 bg-white translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <div className="relative z-10 max-w-md w-full space-y-6" style={{ animation: "var(--animate-fade-in-up,fadeIn 0.4s ease)" }}>
        {/* Logo */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center">
            <LogoMark size={40} bgFill="transparent" bgOpacity={0} />
          </div>
        </div>

        {/* Animated spinner ring */}
        <div className="flex justify-center">
          <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin" />
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">Sistem u nadogradnji</h1>
          <p className="text-white/70 text-sm mt-2 leading-relaxed">
            Trenutno vršimo nadogradnju sistema. Molimo vas da sačekate — bićete automatski preusmereni čim bude gotovo.
          </p>
        </div>

        {expiresAt && (
          <div>
            <p className="text-xs text-white/50 mb-1">Procenjeno preostalo vreme</p>
            <Countdown expiresAt={expiresAt} />
          </div>
        )}

        <div className="flex items-center gap-2 justify-center">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
          </span>
          <span className="text-xs text-white/60">Tapiz · Maintenance Mode</span>
        </div>
      </div>
    </div>
  );
}