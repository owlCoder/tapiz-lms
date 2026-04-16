import { useState, useCallback } from "react";
import { Book, CheckCircle, Eye, Info, RefreshCw, Shield } from "../../icons";
import { Card } from "./AccountSection";

// Konstante koje definišu trenutnu verziju aplikacije
const APP_VERSION = "3.1.1";
const RELEASE_DATE = "April 2026";
const RELEASE_NAME = "A/B";

// Kratak sažetak novina za poslednju verziju
const LATEST_FEATURES = [
  { icon: Eye, text: "Hono backend – 40% brži odgovori" },
  { icon: Shield, text: "End‑to‑end tipizirani RPC klijent" },
  { icon: Book, text: "Middleware arhitektura i server‑side caching" },
];

export function UpdateCheckPage() {
  const [status, setStatus] = useState<"idle" | "checking" | "success">("idle");
  const [progress, setProgress] = useState(0);

  const startCheck = useCallback(() => {
    setStatus("checking");
    setProgress(0);

    const duration = Math.floor(Math.random() * 7000) + 3000;
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const percent = Math.min((elapsed / duration) * 100, 99);
      setProgress(percent);
    }, 50);

    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      setStatus("success");
    }, duration);
  }, []);

  return (
    <Card>
      <div className="flex flex-col items-center justify-center p-4 animate-fade-in-up">
        <div className="w-full max-w-lg">
          <div className="px-2 sm:px-6">
            {/* Status ikona */}
            <div className="flex justify-center mb-6">
              <div
                className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 bg-primary-100 text-primary-700`}
              >
                {status === "success" ? (
                  <CheckCircle className="w-10 h-10 animate-scale-in" />
                ) : (
                  <RefreshCw
                    className={`w-10 h-10 ${status === "checking" ? "animate-spin" : ""
                      }`}
                  />
                )}
              </div>
            </div>

            {/* Glavni naslov */}
            <h2 className="text-xl font-bold text-center text-gray-900 mb-2">
              {status === "success"
                ? "Aplikacija je ažurna"
                : "Potrebna je provera ažuriranja"}
            </h2>

            <p className="text-sm text-center text-gray-600 mb-6">
              {status === "idle" &&
                "Kliknite na dugme da proverite dostupnost nove verzije"}
              {status === "checking" &&
                "Provera servera za najnoviju verziju..."}
              {status === "success" &&
                "Već koristite poslednju dostupnu verziju Evidentiraj"}
            </p>

            {/* Traka napretka */}
            {status === "checking" && (
              <div className="w-full bg-gray-200 rounded-full h-2.5 mb-6 overflow-hidden shadow-inner">
                <div
                  className="bg-primary-600 h-2.5 rounded-full transition-all duration-75 ease-linear animate-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}

            {/* Detalji o poslednjoj verziji */}
            {status === "success" && (
              <div className="mt-6 space-y-4 animate-fade-in-up animate-delay-100">
                <div className="card p-5!">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                      <Info className="w-5 h-5 text-primary-700" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900">
                          Verzija {APP_VERSION}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-medium">
                          {RELEASE_NAME}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Objavljeno {RELEASE_DATE}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Šta je novo
                    </p>
                    <ul className="space-y-2.5">
                      {LATEST_FEATURES.map((feature, idx) => {
                        const Icon = feature.icon;
                        return (
                          <li key={idx} className="flex items-start gap-3">
                            <Icon className="w-4 h-4 text-primary-600 mt-0.5 shrink-0" />
                            <span className="text-sm text-gray-800 leading-relaxed">
                              {feature.text}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <p className="text-center text-xs text-gray-600 animate-fade-in-up animate-delay-200">
                  Poslednja provera: {new Date().toLocaleTimeString("sr-RS")}
                </p>
              </div>
            )}

            {/* Dugme za ponovnu proveru */}
            <div className="mt-6">
              <button
                onClick={startCheck}
                disabled={status === "checking"}
                className={`
                w-full btn-primary justify-center! gap-2 py-3! rounded-xl!
                transition-all duration-200
                ${status === "checking"
                    ? "opacity-60 cursor-not-allowed bg-gray-400! shadow-none!"
                    : "active:scale-[0.98]"
                  }
              `}
              >
                {status === "checking" ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Provera u toku...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Provera ažuriranja
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div></Card>
  );
}